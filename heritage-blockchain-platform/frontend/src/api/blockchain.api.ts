
import axiosClient from './axiosClient';

export interface BlockchainRecord {
  id: string;
  heritageId: string;
  dataHash: string;
  version: number;
  verifier: string;
  transactionHash?: string;
  blockNumber?: number;
  createdAt: string;
  heritage?: { name: string; heritageCode: string };
}

export const blockchainApi = {
  records: () => axiosClient.get<{ success: boolean; data: BlockchainRecord[]; message?: string }>('/blockchain-records')
};

