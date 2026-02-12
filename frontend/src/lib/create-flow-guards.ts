import type { CardData, StepId } from '@/types';

interface CreateStepPrerequisites {
  hasUpload: boolean;
  hasCardData: boolean;
  hasSelectedCard: boolean;
}

interface NextCreateStepInput {
  currentStep: StepId;
  queryStep: StepId | null;
  previousQueryStep: StepId | null;
  prerequisites: CreateStepPrerequisites;
}

function hasRequiredCardData(cardData: CardData): boolean {
  return (
    cardData.description.trim() !== '' &&
    cardData.occasion.trim() !== '' &&
    cardData.artStyle.trim() !== ''
  );
}

function getBlockingStep(prerequisites: CreateStepPrerequisites): StepId {
  if (!prerequisites.hasUpload) return 'upload';
  if (!prerequisites.hasCardData) return 'customize';
  if (!prerequisites.hasSelectedCard) return 'generate';
  return 'fulfill';
}

function getSafeCreateStep(
  requestedStep: StepId,
  prerequisites: CreateStepPrerequisites
): StepId {
  // This gate keeps deep links (for example, /create?step=generate) from
  // bypassing required steps and leaving the flow in an invalid state.
  const isAllowed =
    requestedStep === 'upload' ||
    (requestedStep === 'customize' && prerequisites.hasUpload) ||
    (requestedStep === 'generate' &&
      prerequisites.hasUpload &&
      prerequisites.hasCardData) ||
    (requestedStep === 'fulfill' &&
      prerequisites.hasUpload &&
      prerequisites.hasCardData &&
      prerequisites.hasSelectedCard);

  return isAllowed ? requestedStep : getBlockingStep(prerequisites);
}

function getNextCreateStep({
  currentStep,
  queryStep,
  previousQueryStep,
  prerequisites,
}: NextCreateStepInput): StepId {
  const didQueryStepChange = previousQueryStep !== queryStep;

  if (didQueryStepChange && queryStep) {
    return getSafeCreateStep(queryStep, prerequisites);
  }

  return getSafeCreateStep(currentStep, prerequisites);
}

export { getNextCreateStep, getSafeCreateStep, hasRequiredCardData };
export type { CreateStepPrerequisites };
