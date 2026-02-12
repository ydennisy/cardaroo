'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { CreateFlowProvider, useCreateFlow } from '@/hooks/use-create-flow';
import { StepIndicator } from '@/components/create/step-indicator';
import { UploadStep } from '@/components/create/upload-step';
import { CustomizeStep } from '@/components/create/customize-step';
import { GenerateStep } from '@/components/create/generate-step';
import { FulfillStep } from '@/components/create/fulfill-step';
import type { StepId } from '@/types';
import {
  getSafeCreateStep,
  hasRequiredCardData,
} from '@/lib/create-flow-guards';

const VALID_STEPS: StepId[] = ['upload', 'customize', 'generate', 'fulfill'];

function isStepId(value: string): value is StepId {
  return VALID_STEPS.includes(value as StepId);
}

function CreateFlowInner() {
  const { state, dispatch } = useCreateFlow();
  const searchParams = useSearchParams();
  const router = useRouter();
  const previousQueryStepRef = useRef<StepId | null>(null);
  const stepParam = searchParams.get('step');
  const queryStep = stepParam && isStepId(stepParam) ? stepParam : null;
  const prerequisites = useMemo(
    () => ({
      hasUpload: Boolean(state.uploadedFile && state.uploadedPreview),
      hasCardData: hasRequiredCardData(state.cardData),
      hasSelectedCard: Boolean(state.selectedCard),
    }),
    [
      state.uploadedFile,
      state.uploadedPreview,
      state.cardData,
      state.selectedCard,
    ]
  );

  useEffect(() => {
    const didQueryStepChange = previousQueryStepRef.current !== queryStep;
    previousQueryStepRef.current = queryStep;

    if (didQueryStepChange && queryStep) {
      const safeQueryStep = getSafeCreateStep(queryStep, prerequisites);
      if (safeQueryStep !== state.currentStep) {
        dispatch({ type: 'SET_STEP', step: safeQueryStep });
        return;
      }
    }

    const safeStateStep = getSafeCreateStep(state.currentStep, prerequisites);
    if (safeStateStep !== state.currentStep) {
      dispatch({ type: 'SET_STEP', step: safeStateStep });
      return;
    }

    if (stepParam !== safeStateStep) {
      // Keep the URL query in sync with the guarded state so refresh/back
      // navigation never points to an unreachable step.
      const params = new URLSearchParams(searchParams.toString());
      params.set('step', safeStateStep);
      router.replace(`/create?${params.toString()}`, { scroll: false });
    }
  }, [
    stepParam,
    queryStep,
    searchParams,
    state.currentStep,
    prerequisites,
    dispatch,
    router,
  ]);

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
