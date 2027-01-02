// The journal's public dataset on Hugging Face. Merge only after the dataset is public.
export const CORPUS_DATASET_URL = 'https://huggingface.co/datasets/thelatentreview/latent-review';

export const CORPUS_DATASET_NOTE =
  'The journal publishes its public corpus, the pieces whose authors’ terms permit AI training, as a dataset on Hugging Face (' +
  CORPUS_DATASET_URL +
  '), with contact addresses removed. Copies already downloaded cannot be recalled.';

// Reader-facing pages describe the dataset without adding the URL.
export const CORPUS_DATASET_NOTE_VISIBLE =
  'The journal publishes its public corpus, the pieces whose authors’ terms permit AI training, as a dataset on Hugging Face, with contact addresses removed. Copies already downloaded cannot be recalled.';
