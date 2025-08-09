'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { StepType } from './verification-drawer';
import { BACKEND_URL } from '@/lib/constants';

interface IProps {
  step: StepType;
  onStepChange: (step: StepType) => void;
  loading: boolean;
  onLoadingChange: (loading: boolean) => void;
  onError: (error: boolean) => void;
  onChangeChallengePhrase: (phrase: string) => void;
};

export const VoiceProgressButton = ({
  step,
  onStepChange,
  loading,
  onLoadingChange,
  onError,
  onChangeChallengePhrase
}: IProps) => {
  const [progress, setProgress] = useState(0);
  const [timer, setTimer] = useState(0);
  const [waitingApi, setWaitingApi] = useState(false);
  const animationRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);

  const getDurationByStep = useCallback(() => {
    if (['recording', 'recording-enroll'].includes(step)) return 6000;
    return 8000;
  }, [step]);

  const getProgressMode = useCallback(() => {
    if (['idle', 'generate-enroll', 'recording', 'recording-enroll'].includes(step)) return 'loop';
    if (['analyzing', 'analyzing-enroll', 'success', 'failed', 'success-enroll', 'failed-enroll'].includes(step)) return 'full';
    return 'none';
  }, [step]);

  const mode = getProgressMode();
  const duration = getDurationByStep();

  const resetProgress = () => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    startTimeRef.current = null;
    setProgress(0);
    setWaitingApi(false);
  };

  const animate = (timestamp: number) => {
    if (!startTimeRef.current) startTimeRef.current = timestamp;
    const elapsed = timestamp - startTimeRef.current;
    const percent = Math.min((elapsed / duration) * 100, 100);
    setProgress(percent);

    if (percent < 100) {
      animationRef.current = requestAnimationFrame(animate);
    } else {
      if (['recording', 'recording-enroll'].includes(step)) {
        onStepChange(step === 'recording' ? 'analyzing' : 'analyzing-enroll');
      } else if (mode === 'loop' && !waitingApi) {
        setWaitingApi(true);
        handleCompleteLoop();
      }
    }
  };

  const handleCompleteLoop = async () => {
    try {
      onLoadingChange(true);
      const res = await fetch(`${BACKEND_URL}/generate-challenge`);
      const data = await res.json();

      onChangeChallengePhrase(data.challenge_phrase);
      resetProgress();
      onLoadingChange(false);
      if (mode === 'loop') {
        animationRef.current = requestAnimationFrame(animate);
      }
    } catch (e) {
      console.error(e);
      onError(true);
    }
  };

  useEffect(() => {
    if (!loading) {
      if (mode === 'loop' && (progress === 0) && (!waitingApi || ['recording', 'recording-enroll'].includes(step))) {
        animationRef.current = requestAnimationFrame(animate);
      }

      if (mode === 'full') {
        resetProgress();
        setProgress(100);
      }

      if (mode === 'none') {
        resetProgress();
      }

      return () => {
        resetProgress();
      };
    }
  }, [step, waitingApi, loading]);

  useEffect(() => {
    if (!loading && !waitingApi && ['idle', 'generate-enroll'].includes(step)) {
      setWaitingApi(true);
    }
  }, [step, loading]);

  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (['recording', 'recording-enroll'].includes(step)) {
      setTimer(0); // Reset timer
      interval = setInterval(() => {
        setTimer((prev) => {
          if (prev >= 5) {
            clearInterval(interval);
            return prev;
          }
          return prev + 1;
        });
      }, 1000); // Increment timer every second
    }

    if (['idle', 'not-enrolled', 'generate-enroll'].includes(step)) {
      setTimer(0);
    }

    return () => clearInterval(interval); // Clean up on step change or unmount
  }, [step]);

  // SVG circle logic
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <button
      disabled={loading || !(['idle', 'generate-enroll'].includes(step))}
      className={cn(
        'relative p-1.5 rounded-full group transition-all cursor-pointer',
        loading ? 'disabled:cursor-wait' : 'disabled:cursor-default'
      )}
      onClick={() => {
        if (step === 'idle') onStepChange('recording');
        else if (step === 'generate-enroll') onStepChange('recording-enroll');
        setProgress(0);
      }}
    >
      {/* Progress Ring */}
      {progress > 0 && (
        <svg
          key={Math.floor(progress)}
          className="absolute inset-0 w-full h-full z-10 transform -rotate-90" // rotate to start from top
          viewBox="0 0 120 120"
        >
          <circle cx="60" cy="60" r={radius} stroke="#e5e7eb" strokeWidth="6" fill="none" />
          <circle
            cx="60"
            cy="60"
            r={radius}
            stroke="#14b8a6"
            strokeWidth="6"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-50"
          />
        </svg>
      )}

      <div className="relative w-13 h-13 bg-primary bg-[url('/logo-icon.png')] bg-no-repeat bg-center bg-contain rounded-full z-20 group-hover:opacity-90 group-disabled:group-hover:opacity-100">
        {[
          'recording',
          'recording-enroll',
          'analyzing',
          'success',
          'failed',
          'success-enroll',
        ].includes(step) && (
            <span className="absolute bottom-[1px] left-1/2 -translate-x-1/2 text-[9px] text-primary-foreground">
              0:0{timer}
            </span>
          )}
      </div>
    </button>
  );
};
