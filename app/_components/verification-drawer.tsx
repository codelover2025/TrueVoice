import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import { cn, convertWebmToWav } from '@/lib/utils';
import { VoiceProgressButton } from './voice-progress-button';
import { useVoiceRecorder } from '@/hooks/use-voice-recorder';
import { BACKEND_URL } from '@/lib/constants';
import { useRouter } from 'next/navigation';

interface IProps {
  open: boolean;
}

export type StepType =
  | 'idle'
  | 'recording'
  | 'analyzing'
  | 'success'
  | 'failed'
  | 'not-enrolled'
  | 'generate-enroll'
  | 'recording-enroll'
  | 'analyzing-enroll'
  | 'failed-enroll'
  | 'success-enroll';

export function VerificationDrawer({ open }: IProps) {
  const [step, setStep] = useState<StepType>('idle');
  const [challengePhrase, setChallengePhrase] = useState('');
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const navigate = useRouter();

  const { startRecording } = useVoiceRecorder(async (audioBlob) => {
    const wavBlob = await convertWebmToWav(audioBlob);

    if (step === 'generate-enroll') {
      try {
        const formData = new FormData();
        formData.append('email', emailInput);
        formData.append('challenge_text', challengePhrase);
        formData.append('audio', wavBlob, 'voice.wav');

        const res = await fetch(`${BACKEND_URL}/enroll-voice`, {
          method: 'POST',
          body: formData,
        });

        if (res.status === 422) {
          setStep('failed-enroll');
        } else {
          setEmail(emailInput);
          localStorage.setItem('email', emailInput);
          setEmailInput('');

          setTimeout(() => {
            setStep('success-enroll');
          }, 1000);
        }
      } catch (error) {
        console.error(error);
        setStep('failed-enroll');
      }
    } else if (step === 'idle') {
      try {
        const formData = new FormData();
        formData.append('email', email);
        formData.append('challenge_text', challengePhrase);
        formData.append('audio', wavBlob, 'voice.wav');

        const res = await fetch(`${BACKEND_URL}/secure-verify-voice`, {
          method: 'POST',
          body: formData,
        });

        if ([422, 500, 503].includes(res.status)) setStep('failed');
        else {
          const data = await res.json();
          setStep(data?.identity_verified ? 'success' : 'failed');
        };
      } catch (error) {
        console.error(error);
        setStep('failed');
      }
    }
  });

  const handleSubmitEmail = () => {
    setStep('generate-enroll');
  }

  const fetchPhrase = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/generate-challenge`);
      const data = await res.json();

      setChallengePhrase(data.challenge_phrase);
      setLoading(false);
    } catch (error) {
      console.log(error);
      setError(true);
    }
  }

  useEffect(() => {
    if (['success-enroll'].includes(step)) {
      setTimeout(() => {
        setLoading(true);
        fetchPhrase();
        setStep('idle');
      }, 2000);
    } else if (['success'].includes(step)) {
      navigate.push('/success');
    }
  }, [step]);

  useEffect(() => {
    fetchPhrase();
  }, []);

  useEffect(() => {
    if (open && !email) {
      setStep('not-enrolled');
    }
  }, [open, email]);

  useEffect(() => {
    const email = localStorage.getItem('email');
    setEmail(email || '');
  }, []);

  return (
    <Drawer open={open}>
      <DrawerContent forceMount>
        <div className="w-full max-w-sm mx-auto px-2 sm:px-4 pt-6 pb-8">
          <DrawerHeader className="hidden">
            <DrawerTitle>Transfer Verification</DrawerTitle>
            <DrawerDescription>Verification using your voice.</DrawerDescription>
          </DrawerHeader>

          <div
            className={cn(
              'relative w-full bg-secondary/10 flex py-4 px-2 sm:px-4 rounded-lg',
              !['idle', 'generate-enroll'].includes(step) && 'gap-3'
            )}
          >
            {!error && loading && (
              <div className="absolute inset-0 bg-white/10 backdrop-blur-xs flex flex-col justify-center items-center z-30">
                <LoaderCircle className="w-4 h-4 animate-spin" />
              </div>
            )}
            {error && (
              <div className="p-2">
                <p className="font-medium text-sm text-center text-destructive">
                  Failed to get new phrase. Please refresh!
                </p>
              </div>
            )}
            {!error && (
              <>
                <VoiceProgressButton
                  onChangeChallengePhrase={setChallengePhrase}
                  step={step}
                  onStepChange={(newStep) => {
                    if (['recording', 'recording-enroll'].includes(newStep)) startRecording();
                    setStep(newStep);
                  }}
                  loading={loading}
                  onLoadingChange={setLoading}
                  onError={setError}
                />

                <div
                  className={cn(
                    'flex-1 text-center space-y-1.5',
                    !['not-enrolled', 'idle', 'generate-enroll'].includes(step) &&
                    'flex flex-col justify-center items-start'
                  )}
                >
                  {['idle', 'generate-enroll'].includes(step) && (
                    <p className="text-[11px] font-[family-name:var(--font-cutive-mono)] font-light">
                      Tap icon & say the phrase in <span className="text-destructive">0:07 sec</span>
                    </p>
                  )}
                  {['recording', 'recording-enroll'].includes(step) && (
                    <p className="text-sm text-secondary font-light animate-pulse">
                      Recording...
                    </p>
                  )}
                  {['analyzing', 'analyzing-enroll'].includes(step) && (
                    <p className="text-sm text-secondary font-light animate-pulse">
                      Analyzing...
                    </p>
                  )}
                  {['success', 'success-enroll'].includes(step) && (
                    <p className="text-sm text-green-600">
                      {step === 'success' ? 'Verification' : 'Enrollment'} successfull!
                    </p>
                  )}
                  {['failed', 'failed-enroll'].includes(step) && (
                    <p className="text-sm text-destructive">
                      {step === 'failed' ? 'Verification' : 'Enrollment'} failed.{' '}
                      <button
                        className="underline cursor-pointer"
                        onClick={() => {
                          setLoading(true);
                          fetchPhrase();
                          setStep(step === 'failed' ? 'idle' : 'generate-enroll')
                        }}
                      >
                        Try again!
                      </button>
                    </p>
                  )}
                  {step === 'not-enrolled' && (
                    <>
                      <p className="text-left text-[11px] text-destructive font-light">
                        Oops! You&apos;re not enrolled
                      </p>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleSubmitEmail();
                        }}
                        className="w-full flex gap-3"
                      >
                        <Input
                          placeholder="Enter email to start"
                          type="email"
                          value={emailInput}
                          onChange={(e) => setEmailInput(e.target.value)}
                          className="bg-white h-8 text-xs font-normal focus-visible:ring-0 focus-visible:ring-offset-0"
                          required
                        />
                        <Button
                          type="submit"
                          variant="secondary"
                          size="icon"
                          className="size-8"
                        >
                          <ArrowRight className="w-3 h-3" />
                        </Button>
                      </form>
                    </>
                  )}
                  {['idle', 'generate-enroll'].includes(step) && (
                    <p className="font-medium text-sm">{challengePhrase}</p>
                  )}
                </div>
              </>
            )}

            <div className="absolute bottom-2 right-2 h-3 aspect-[16/4] bg-[url('/logo-text.png')] bg-no-repeat bg-center bg-contain" />
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
