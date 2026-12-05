import type { Request, Response } from 'express';
import { BlockchainService } from '../services/blockchain.service.js';

export class BlockchainController {
  async listRecords(_req: Request, res: Response) {
    try {
      const records = await BlockchainService.listRecords();

      return res.status(200).json({
        success: true,
        data: records,
        message: 'Lấy danh sách bản ghi Blockchain thành công',
      });
    } catch (error) {
      console.error('Lỗi khi lấy danh sách bản ghi Blockchain:', error);
      return res.status(500).json({
        success: false,
        data: [],
        message: 'Lỗi hệ thống khi lấy danh sách bản ghi Blockchain',
      });
    }
  }
}
