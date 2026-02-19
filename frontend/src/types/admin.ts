type AdminCardImageMeta = {
  format: string | null;
  width: number | null;
  height: number | null;
  sizeBytes: number;
  megabytes: number;
  pixels: number | null;
  aspectRatio: number | null;
  aspectRatioLabel: string | null;
};

type LoadedAdminCardStage = {
  stage: string;
  status: 'ready';
  image: string;
  meta: AdminCardImageMeta;
};

type MissingAdminCardStage = {
  stage: string;
  status: 'missing';
  error: string;
};

type AdminCardStage = LoadedAdminCardStage | MissingAdminCardStage;

type AdminCard = {
  id: string;
  description: string;
  occasion: string;
  artStyle: string;
  createdAt: number;
  updatedAt: number;
  prompt: string;
  stages: AdminCardStage[];
};

type AdminCardsResponse = {
  totalCount: number;
  cards: AdminCard[];
};

export type {
  AdminCardImageMeta,
  LoadedAdminCardStage,
  MissingAdminCardStage,
  AdminCardStage,
  AdminCard,
  AdminCardsResponse,
};
