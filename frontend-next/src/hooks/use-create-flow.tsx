'use client';

import {
  createContext,
  useContext,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react';
import type { CardData, GeneratedCard, StepId } from '@/types';

interface CreateFlowState {
  currentStep: StepId;
  uploadedFile: File | null;
  uploadedPreview: string | null;
  cardData: CardData;
  generatedCards: GeneratedCard[];
  selectedCard: GeneratedCard | null;
  isGenerating: boolean;
  generateError: string | null;
  ecardStatus: 'idle' | 'loading' | 'success' | 'error';
  ecardError: string | null;
}

type CreateFlowAction =
  | { type: 'SET_STEP'; step: StepId }
  | { type: 'SET_UPLOAD'; file: File; preview: string }
  | { type: 'CLEAR_UPLOAD' }
  | { type: 'SET_CARD_DATA'; data: Partial<CardData> }
  | { type: 'START_GENERATE' }
  | { type: 'ADD_GENERATED_CARD'; card: GeneratedCard }
  | { type: 'FINISH_GENERATE' }
  | { type: 'SET_GENERATED'; cards: GeneratedCard[] }
  | { type: 'GENERATE_ERROR'; error: string }
  | { type: 'SELECT_CARD'; card: GeneratedCard }
  | {
      type: 'SET_ECARD_STATUS';
      status: 'idle' | 'loading' | 'success' | 'error';
      error?: string;
    }
  | { type: 'RESET' };

const initialState: CreateFlowState = {
  currentStep: 'upload',
  uploadedFile: null,
  uploadedPreview: null,
  cardData: { description: '', occasion: '', artStyle: '' },
  generatedCards: [],
  selectedCard: null,
  isGenerating: false,
  generateError: null,
  ecardStatus: 'idle',
  ecardError: null,
};

function createFlowReducer(
  state: CreateFlowState,
  action: CreateFlowAction
): CreateFlowState {
  switch (action.type) {
    case 'SET_STEP':
      return { ...state, currentStep: action.step };
    case 'SET_UPLOAD':
      return {
        ...state,
        uploadedFile: action.file,
        uploadedPreview: action.preview,
      };
    case 'CLEAR_UPLOAD':
      return {
        ...state,
        uploadedFile: null,
        uploadedPreview: null,
        ecardStatus: 'idle',
        ecardError: null,
      };
    case 'SET_CARD_DATA':
      return { ...state, cardData: { ...state.cardData, ...action.data } };
    case 'START_GENERATE':
      return {
        ...state,
        isGenerating: true,
        generateError: null,
        generatedCards: [],
        selectedCard: null,
      };
    case 'ADD_GENERATED_CARD':
      if (state.generatedCards.some((card) => card.id === action.card.id)) {
        return state;
      }
      return {
        ...state,
        generatedCards: [...state.generatedCards, action.card],
      };
    case 'FINISH_GENERATE':
      return {
        ...state,
        isGenerating: false,
      };
    case 'SET_GENERATED':
      return {
        ...state,
        isGenerating: false,
        generatedCards: action.cards,
      };
    case 'GENERATE_ERROR':
      return {
        ...state,
        isGenerating: false,
        generateError: action.error,
      };
    case 'SELECT_CARD':
      return { ...state, selectedCard: action.card };
    case 'SET_ECARD_STATUS':
      return {
        ...state,
        ecardStatus: action.status,
        ecardError: action.error ?? null,
      };
    case 'RESET':
      return { ...initialState };
    default:
      return state;
  }
}

const CreateFlowContext = createContext<{
  state: CreateFlowState;
  dispatch: Dispatch<CreateFlowAction>;
} | null>(null);

function CreateFlowProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(createFlowReducer, initialState);

  return (
    <CreateFlowContext.Provider value={{ state, dispatch }}>
      {children}
    </CreateFlowContext.Provider>
  );
}

function useCreateFlow() {
  const ctx = useContext(CreateFlowContext);
  if (!ctx) {
    throw new Error('useCreateFlow must be used within CreateFlowProvider');
  }
  return ctx;
}

export { CreateFlowProvider, useCreateFlow };
export type { CreateFlowState, CreateFlowAction };
