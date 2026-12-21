import {
  API_ROUTES,
  accountSchema,
  fiProjectionSchema,
  healthReportSchema,
  importBatchSchema,
  netWorthSummarySchema,
  storageFileSchema,
  type FiPlanSettingsInput,
  type StartImport,
} from '@my-slow-fi/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiRequest } from './client';

/*
 * Typed hooks over the API. Each one resolves to a Result (data.ok / data.error),
 * so components handle expected failures explicitly instead of via thrown errors.
 */

export const useHealth = () =>
  useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => apiRequest(API_ROUTES.health, healthReportSchema, { signal }),
    refetchInterval: 15_000,
  });

export const useAccounts = () =>
  useQuery({
    queryKey: ['accounts'],
    queryFn: ({ signal }) => apiRequest(API_ROUTES.accounts, z.array(accountSchema), { signal }),
  });

export const useNetWorth = () =>
  useQuery({
    queryKey: ['net-worth'],
    queryFn: ({ signal }) => apiRequest(API_ROUTES.netWorth, netWorthSummarySchema, { signal }),
  });

export const useImportFiles = () =>
  useQuery({
    queryKey: ['imports', 'files'],
    queryFn: ({ signal }) =>
      apiRequest(API_ROUTES.importFiles, z.array(storageFileSchema), { signal }),
  });

export const useImportBatches = () =>
  useQuery({
    queryKey: ['imports', 'batches'],
    queryFn: ({ signal }) => apiRequest(API_ROUTES.imports, z.array(importBatchSchema), { signal }),
  });

export const useStartImport = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: StartImport) =>
      apiRequest(API_ROUTES.imports, importBatchSchema, { method: 'POST', body }),
    onSuccess: (result) => {
      if (result.ok) void queryClient.invalidateQueries({ queryKey: ['imports', 'batches'] });
    },
  });
};

export const useFiProjection = () =>
  useMutation({
    mutationFn: (settings: FiPlanSettingsInput) =>
      apiRequest(API_ROUTES.fiPlanProjection, fiProjectionSchema, {
        method: 'POST',
        body: settings,
      }),
  });
