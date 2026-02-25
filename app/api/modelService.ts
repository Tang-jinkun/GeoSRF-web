import { httpClient, buildUrl } from './httpClient';

export interface ModelSuite {
  id: string;
  name: string;
  description: string;
  version: string;
  modelCount: number;
}

// ── Run types ────────────────────────────────────────────────────────────────

export type RunStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED'

export interface OutputFileInfo {
  name: string;
  relativePath: string;
  size: number;
  contentType: string;
  /** Storage key in the asset library, present after the run has been uploaded */
  assetKey?: string;
}

export interface ModelRun {
  id: string;
  modelId: string;
  modelName: string;
  status: RunStatus;
  inputs: Record<string, string>;
  logs: string[];
  outputFiles: OutputFileInfo[];
  /** Virtual folder path in the asset store where output files were uploaded */
  outputAssetFolder?: string;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

// ─────────────────────────────────────────────────────────────────────────────
export interface ModelParameter {
  id: string;
  name: string;
  displayName: string;
  description: string;
  type: string;
  required: boolean;
  defaultValue?: string;
  validationRule?: string;
}

export interface Model {
  id: string;
  name: string;
  description: string;
  category: string;
  version: string;
  provider: string;
  parameters?: ModelParameter[];
  createdAt: string;
  updatedAt: string;
}

export const modelService = {
  getAllModels: async (): Promise<Model[]> => {
    try {
      const response = await httpClient.get<Model[]>('/api/models');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch models', error);
      return [];
    }
  },

  getModelById: async (id: string): Promise<Model | null> => {
    try {
      const response = await httpClient.get<Model>(`/api/models/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch model with id ${id}`, error);
      return null;
    }
  },

  createModel: async (model: Partial<Model>): Promise<Model | null> => {
    try {
      const response = await httpClient.post<Model>('/api/models', model);
      return response.data;
    } catch (error) {
        console.error('Failed to create model', error);
        return null;
    }
  },

  getSuites: async (): Promise<ModelSuite[]> => {
    try {
      const response = await httpClient.get<ModelSuite[]>('/api/models/suites');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch model suites', error);
      return [];
    }
  },

  getModelsBySuite: async (suiteId: string): Promise<Model[]> => {
    try {
      const response = await httpClient.get<Model[]>(`/api/models/suites/${suiteId}/models`);
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch models for suite ${suiteId}`, error);
      return [];
    }
  },

  // ── Run API ────────────────────────────────────────────────────────────────

  createModelRun: async (modelId: string, formData: FormData): Promise<ModelRun> => {
    const response = await httpClient.post<ModelRun>(
      `/api/models/${modelId}/runs`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return response.data;
  },

  getModelRun: async (runId: string): Promise<ModelRun | null> => {
    try {
      const response = await httpClient.get<ModelRun>(`/api/models/runs/${runId}`);
      return response.data;
    } catch {
      return null;
    }
  },

  listModelRuns: async (modelId: string): Promise<ModelRun[]> => {
    try {
      const response = await httpClient.get<ModelRun[]>(`/api/models/${modelId}/runs`);
      return response.data;
    } catch {
      return [];
    }
  },

  getRunOutputFileUrl: (runId: string, filename: string): string => {
    return buildUrl(`/api/models/runs/${runId}/output-file?filename=${encodeURIComponent(filename)}`);
  },
};
