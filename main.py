from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import tempfile
import os
import torch
import torchaudio
import json
import uuid
from datetime import datetime
from speechbrain.pretrained import SpectralMaskEnhancement, EncoderClassifier
from speechbrain.dataio.dataio import read_audio
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
import sqlite3

# Initialize FastAPI
app = FastAPI()

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def load_models():
    models_loaded = False
    enhancer = None
    classifier = None
    
    try:
        print("Loading denoiser model...")
        enhancer = SpectralMaskEnhancement.from_hparams(
            source="speechbrain/metricgan-plus-voicebank",
            savedir="pretrained_models/metricgan-plus-voicebank",
            run_opts={"device":"cpu"},
            download_only=False
        )
        print("Loading speaker verification model...")
        classifier = EncoderClassifier.from_hparams(
            source="speechbrain/spkrec-ecapa-voxceleb",
            savedir="pretrained_models/spkrec-ecapa-voxceleb",
            run_opts={"device":"cpu"},
            download_only=False
        )
        models_loaded = True
        print("All models loaded successfully!")
    except Exception as e:
        print(f"Error loading models: {str(e)}")
        print("\nTroubleshooting steps:")
        print("1. Check your internet connection")
        print("2. Try using a VPN if you're in a region with restricted access")
        print("3. Visit https://huggingface.co/speechbrain to check if the models are accessible")
        print("4. For development, you can try downloading the models manually and place them in the 'pretrained_models' directory")
    
    return models_loaded, enhancer, classifier

# Initialize models
models_loaded, enhancer, classifier = load_models()
if not models_loaded:
    print("\nWARNING: Could not load all models. Some features may not work properly.")
    print("The application will continue to run, but voice processing features will be disabled.")

# Database setup
DB_PATH = os.environ.get("DB_PATH", "truevoice.db")
def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Users table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Voiceprints table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS voiceprints (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            embedding BLOB NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    ''')
    
    # Verifications table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS verifications (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            challenge_text TEXT NOT NULL,
            transcription TEXT,
            liveness_verified BOOLEAN,
            identity_verified BOOLEAN,
            confidence_score REAL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    ''')
    
    conn.commit()
    conn.close()

init_db()

# Helper functions
def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def extract_embedding(audio_path):
    # Extract speaker embedding using SpeechBrain ECAPA
    if not models_loaded or classifier is None:
        raise HTTPException(
            status_code=503,
            detail="Speaker verification model not available. Please check if the models were loaded correctly."
        )
    try:
        signal = read_audio(audio_path)
        embedding = classifier.encode_batch(signal)
        return embedding.squeeze(0).numpy()
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error extracting voice features: {str(e)}"
        )

def transcribe_audio(audio_path):
    """Transcribe audio using Whisper (placeholder)"""
    # TODO: Implement actual Whisper transcription
    return "My voice is my password"

def fuzzy_match(text1, text2, threshold=0.8):
    """Fuzzy string matching for liveness check"""
    from difflib import SequenceMatcher
    similarity = SequenceMatcher(None, text1.lower(), text2.lower()).ratio()
    return similarity >= threshold, similarity

# API Endpoints
@app.get("/check-enrollment")
async def check_enrollment(email: str):
    """Check if user has enrolled voiceprint"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT id FROM users WHERE email = ?", (email,))
    user = cursor.fetchone()
    
    if user:
        cursor.execute("SELECT id FROM voiceprints WHERE user_id = ?", (user['id'],))
        voiceprint = cursor.fetchone()
        conn.close()
        return {"enrolled": voiceprint is not None}
    
    conn.close()
    return {"enrolled": False}

@app.get("/generate-challenge")
async def generate_challenge():
    """Generate a random challenge phrase"""
    challenges = [
        "My voice is my password",
        "Today is a bright sunny day",
        "Secure authentication with my voice",
        "I trust Truevoice for security",
        "This is my unique voice signature"
    ]
    import random
    return {"challenge_phrase": random.choice(challenges)}

@app.post("/enroll-voice")
async def enroll_voice(email: str = Form(...), audio: UploadFile = File(...), challenge_text: str = Form(...)):
    """Enroll user's voiceprint with noise cancellation"""
    if not models_loaded or enhancer is None or classifier is None:
        raise HTTPException(
            status_code=503,
            detail="Required models not available. Please check if the models were loaded correctly."
        )
        
    tmp_path = None
    enhanced_path = None
    
    try:
        # Save uploaded audio
        with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as tmp:
            tmp.write(await audio.read())
            tmp_path = tmp.name

        # Apply noise reduction
        enhanced_path = tmp_path.replace(".wav", "_enhanced.wav")
        signal, fs = torchaudio.load(tmp_path)
        enhanced_signal = enhancer.enhance_batch(signal)
        torchaudio.save(enhanced_path, enhanced_signal.squeeze(1), fs)

        # Transcribe audio
        transcription = transcribe_audio(enhanced_path)
        
        # Check liveness
        liveness_passed, similarity = fuzzy_match(transcription, challenge_text)
        
        if not liveness_passed:
            return {"success": False, "message": "Liveness check failed. Please speak the exact challenge phrase."}

        # Extract embedding
        embedding = extract_embedding(enhanced_path)
        
        # Store in database
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Create user if doesn't exist
        cursor.execute("SELECT id FROM users WHERE email = ?", (email,))
        user = cursor.fetchone()
        if not user:
            user_id = str(uuid.uuid4())
            cursor.execute("INSERT INTO users (id, email) VALUES (?, ?)", (user_id, email))
        else:
            user_id = user['id']
        
        # Store voiceprint
        voiceprint_id = str(uuid.uuid4())
        embedding_bytes = embedding.tobytes()
        cursor.execute("INSERT INTO voiceprints (id, user_id, embedding) VALUES (?, ?, ?)", 
                      (voiceprint_id, user_id, embedding_bytes))
        
        conn.commit()
        conn.close()
        
        return {"success": True, "message": "Voice enrolled successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error during voice enrollment: {str(e)}"
        )
    finally:
        # Clean up temporary files
        if tmp_path and os.path.exists(tmp_path):
            os.remove(tmp_path)
        if enhanced_path and os.path.exists(enhanced_path):
            os.remove(enhanced_path)

@app.post("/secure-verify-voice")
async def secure_verify_voice(email: str = Form(...), audio: UploadFile = File(...), challenge_text: str = Form(...)):
    """Verify voice identity and liveness with noise cancellation"""
    if not models_loaded or enhancer is None or classifier is None:
        raise HTTPException(
            status_code=503,
            detail="Required models not available. Please check if the models were loaded correctly."
        )
        
    tmp_path = None
    enhanced_path = None
    
    try:
        # Save uploaded audio
        with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as tmp:
            tmp.write(await audio.read())
            tmp_path = tmp.name

        # Apply noise reduction
        enhanced_path = tmp_path.replace(".wav", "_enhanced.wav")
        signal, fs = torchaudio.load(tmp_path)
        enhanced_signal = enhancer.enhance_batch(signal)
        torchaudio.save(enhanced_path, enhanced_signal.squeeze(1), fs)

        # Transcribe audio
        transcription = transcribe_audio(enhanced_path)
        
        # Check liveness
        liveness_passed, similarity = fuzzy_match(transcription, challenge_text)
        
        if not liveness_passed:
            return {
                "liveness_verified": False, 
                "identity_verified": False, 
                "confidence_score": 0.0,
                "message": "Liveness check failed. Please speak the exact challenge phrase."
            }

        # Extract embedding
        current_embedding = extract_embedding(enhanced_path)
        
        # Get stored embedding
        conn = get_db_connection()
        cursor = conn.cursor()
        
        cursor.execute("""
            SELECT vp.embedding 
            FROM voiceprints vp 
            JOIN users u ON vp.user_id = u.id 
            WHERE u.email = ?
        """, (email,))
        
        stored_voiceprint = cursor.fetchone()
        
        if not stored_voiceprint:
            return {
                "liveness_verified": True, 
                "identity_verified": False, 
                "confidence_score": 0.0,
                "message": "No voiceprint found for this user. Please enroll first."
            }

        # Load stored embedding
        stored_embedding = np.frombuffer(stored_voiceprint['embedding'], dtype=np.float32)
        
        # Calculate similarity
        similarity_score = cosine_similarity(
            [current_embedding], 
            [stored_embedding]
        )[0][0]
        
        # Determine verification
        identity_verified = similarity_score > 0.75
        confidence_score = float(similarity_score)
        
        # Store verification record
        cursor.execute("""
            SELECT id FROM users WHERE email = ?
        """, (email,))
        user = cursor.fetchone()
        
        if user:
            verification_id = str(uuid.uuid4())
            cursor.execute("""
                INSERT INTO verifications 
                (id, user_id, challenge_text, transcription, liveness_verified, identity_verified, confidence_score)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            """, (verification_id, user['id'], challenge_text, transcription, liveness_passed, identity_verified, confidence_score))
            
            conn.commit()
        
        return {
            "liveness_verified": liveness_passed,
            "identity_verified": identity_verified,
            "confidence_score": confidence_score,
            "message": "Verification successful" if identity_verified else "Verification failed: voice not recognized"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error during voice verification: {str(e)}"
        )
    finally:
        # Clean up temporary files
        if tmp_path and os.path.exists(tmp_path):
            os.remove(tmp_path)
        if enhanced_path and os.path.exists(enhanced_path):
            os.remove(enhanced_path)
        if 'conn' in locals():
            conn.close()

@app.get("/get-risk-score")
async def get_risk_score(email: str):
    """Get last verification risk/confidence score"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        cursor.execute("""
            SELECT confidence_score, created_at 
            FROM verifications 
            WHERE user_id IN (SELECT id FROM users WHERE email = ?)
            ORDER BY created_at DESC 
            LIMIT 1
        """, (email,))
        
        result = cursor.fetchone()
        conn.close()
        
        if result:
            return {
                "risk_score": 1.0 - result['confidence_score'],
                "confidence_score": result['confidence_score'],
                "timestamp": result['created_at']
            }
        
        return {"risk_score": 1.0, "confidence_score": 0.0, "message": "No verification records found"}
        
    except Exception as e:
        return {"risk_score": 1.0, "confidence_score": 0.0, "error": str(e)}

# Health check endpoint
@app.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
