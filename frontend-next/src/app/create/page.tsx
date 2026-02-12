'use client';

import { Suspense, useEffect, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { CreateFlowProvider, useCreateFlow } from '@/hooks/use-create-flow';
import { StepIndicator } from '@/components/create/step-indicator';
import { UploadStep } from '@/components/create/upload-step';
import { CustomizeStep } from '@/components/create/customize-step';
import { GenerateStep } from '@/components/create/generate-step';
import { FulfillStep } from '@/components/create/fulfill-step';
import type { StepId } from '@/types';

const VALID_STEPS: StepId[] = ['upload', 'customize', 'generate', 'fulfill'];

function isStepId(value: string): value is StepId {
  return VALID_STEPS.includes(value as StepId);
}

function CreateFlowInner() {
  const { state, dispatch } = useCreateFlow();
  const searchParams = useSearchParams();
  const router = useRouter();
  const currentStepRef = useRef(state.currentStep);
  currentStepRef.current = state.currentStep;

  useEffect(() => {
    const stepParam = searchParams.get('step');
    if (
      stepParam &&
      isStepId(stepParam) &&
      stepParam !== currentStepRef.current
    ) {
      dispatch({ type: 'SET_STEP', step: stepParam });
    }
  }, [searchParams, dispatch]);

  useEffect(() => {
    const current = searchParams.get('step');
    if (current !== state.currentStep) {
      const params = new URLSearchParams(searchParams.toString());
      params.set('step', state.currentStep);
      router.replace(`/create?${params.toString()}`, { scroll: false });
    }
  }, [state.currentStep, searchParams, router]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <StepIndicator currentStep={state.currentStep} />
      {state.currentStep === 'upload' && <UploadStep />}
      {state.currentStep === 'customize' && <CustomizeStep />}
      {state.currentStep === 'generate' && <GenerateStep />}
      {state.currentStep === 'fulfill' && <FulfillStep />}
    </div>
  );
}

function CreatePage() {
  return (
    <Suspense>
      <CreateFlowProvider>
        <CreateFlowInner />
      </CreateFlowProvider>
    </Suspense>
  );
}

export default CreatePage;
