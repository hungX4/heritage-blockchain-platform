import { AppDataSource } from "../config/database.js";
import { HeritageVersionMedia } from "../models/heritage-version-media.model.js";
import { HeritageVersion } from "../models/heritage-version.model.js";
import { Heritage } from "../models/heritage.model.js";
import { HeritageStatus } from "../types/enums/heritage.enum.js";
import { HeritageSnapshot } from "../types/interface/heritage-snapshot.type.js";
import { sha256 } from "../utils/hash.until.js";
import { BlockchainService } from "./blockchain.service.js";
import { BlockchainRecord } from "../models/blockchain-record.model.js";
export interface GetVersionFilter {
  search?: string;
  location?: string;
  fieldId?: string;
  fieldCode?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

const formatToIso = (dateVal?: string | Date | null) => {
  if (!dateVal) return null;
  if (dateVal instanceof Date) return dateVal.toISOString();
  // Nếu đã là string thì tạo Date object từ string đó
  return new Date(dateVal).toISOString();
};
export class HeritageVersionService {
  private static versionRepo = AppDataSource.getRepository(HeritageVersion);
  private static IPFS_GATEWAY = 'https://gateway.pinata.cloud/ipfs';

  static async publish(
    heritageId: string,
    adminId: string
  ): Promise<HeritageVersion> {
    const savedVersion = await AppDataSource.transaction(async (manager) => {
      const heritageRepo = manager.getRepository(Heritage);
      const versionRepo = manager.getRepository(HeritageVersion);
      const versionMediaRepo = manager.getRepository(HeritageVersionMedia);

      const heritage = await heritageRepo
        .createQueryBuilder('heritage')
        .leftJoinAndSelect('heritage.field', 'field')
        .leftJoinAndSelect('heritage.media', 'media')
        .where('heritage.id = :heritageId', { heritageId })
        .setLock('pessimistic_write')
        .getOne();

      if (!heritage) {
        throw new Error('Không tìm thấy Heritage');
      }

      if (heritage.status !== HeritageStatus.VERIFIED) {
        throw new Error('Chỉ Heritage đã được VERIFIED mới được Publish');
      }

      if (!heritage.sourceDocumentCid) {
        throw new Error('Heritage chưa có SourceDocumentId');
      }

      //get next version
      const latestVersion = await versionRepo
        .createQueryBuilder('version')
        .select('MAX(version.version)', 'max')
        .where('version.heritageId = :heritageId', { heritageId })
        .getRawOne<{ max: number | null }>();

      const nextVersion = (latestVersion?.max ?? 0) + 1;

      const media = [...(heritage.media ?? [])]
        .sort((a, b) => {
          if (a.order !== b.order) {
            return a.order - b.order;
          }

          return a.id.localeCompare(b.id);
        });

      const snapshot: HeritageSnapshot = {
        schemaVersion: 1,

        heritage: {
          heritageCode: heritage.heritageCode,
          name: heritage.name,
          description: heritage.description,
          location: heritage.location,

          source: heritage.source,
          sourceOrganization: heritage.sourceOrganization,

          sourceDocumentNumber:
            heritage.sourceDocumentNumber ?? null,

          sourceUrl: heritage.sourceUrl ?? null,

          sourceDocumentCid:
            heritage.sourceDocumentCid ?? null,

          recognizedAt: heritage.recognizedAt
            ? formatToIso(heritage.recognizedAt)
            : null,
        },

        field: {
          code: heritage.field.code,
          name: heritage.field.name,
        },

        media: media.map(item => ({
          type: item.type,
          cid: item.cid,
          caption: item.caption as string | null,
          order: item.order
        }))
      }

      //hash snapshot
      const dataHash = sha256(snapshot);

      //create heritage version
      const version = versionRepo.create({
        heritageId: heritage.id,
        version: nextVersion,
        canonicalData: snapshot,
        dataHash,
        createdBy: adminId
      })

      const saved = await versionRepo.save(version);

      //copy media ---> version Media
      if (media.length > 0) {
        const versionMediaEntities = media.map((item) => {
          return versionMediaRepo.create({
            versionId: saved.id!,
            type: item.type,
            url: item.url,
            cid: item.cid,
            caption: item.caption,
            order: item.order,
            fileName: item.fileName,
            mimeType: item.mimeType,
            fileSize: item.fileSize,
            thumbnailUrl: item.thumbnailUrl
          });
        });

        await versionMediaRepo.save(versionMediaEntities);
      }

      return versionRepo.findOneOrFail({
        where: {
          id: saved.id,
        },
        relations: [
          'heritage',
          'heritage.field',
          'media'
        ],
      });
    })

    const blockchainResult = await BlockchainService.publishVersion(
      savedVersion.heritageId,
      savedVersion.version,
      savedVersion.dataHash
    );

    // PHASE 3: UPDATE DATABASE SAU KHI BLOCKCHAIN SUCCESS
    // =========================================================

    await AppDataSource.transaction(async (manager) => {
      const versionRepo = manager.getRepository(HeritageVersion);
      const heritageRepo = manager.getRepository(Heritage);
      const blockchainRecordRepo = manager.getRepository(BlockchainRecord);

      // 12. Lưu transaction hash vào heritage_versions
      savedVersion.blockchainTxHash = blockchainResult.txHash;
      await versionRepo.save(savedVersion);

      // 13. Ghi sổ cái vào bảng blockchain_records
      const record = blockchainRecordRepo.create({
        heritageId: savedVersion.heritageId,
        dataHash: savedVersion.dataHash,
        version: savedVersion.version,
        verifier: adminId || 'SYSTEM',
        transactionHash: blockchainResult.txHash,
        blockNumber: blockchainResult.blockNumber,
      });
      await blockchainRecordRepo.save(record);

      // 14. Đổi Heritage -> PUBLISHED
      await heritageRepo.update(savedVersion.heritageId, {
        status: HeritageStatus.PUBLISHED,
      });
    });

    // 15. Return version cuối cùng
    return this.versionRepo.findOneOrFail({
      where: {
        id: savedVersion.id,
      },
      relations: [
        "heritage",
        "heritage.field",
        "media"
      ],
    });
  }

  static async getLatestVersion(filters: GetVersionFilter) {
    const page = Math.max(1, filters.page || 1);
    const limit = Math.max(1, filters.limit || 12);
    const skip = (page - 1) * limit;

    // 1. Subquery lấy MAX(version) cho từng heritageId
    const latestVersionSubQuery = this.versionRepo
      .createQueryBuilder('sub')
      .select('sub.heritageId', 'sub_heritageId')
      .addSelect('MAX(sub.version)', 'max_version')
      .groupBy('sub.heritageId');

    // 2. Query chính INNER JOIN Subquery + Relation Heritage & Field
    const query = this.versionRepo
      .createQueryBuilder('version')
      .innerJoin(
        `(${latestVersionSubQuery.getQuery()})`,
        'latest',
        'version.heritageId = latest.sub_heritageId AND version.version = latest.max_version'
      )
      .setParameters(latestVersionSubQuery.getParameters())
      .leftJoinAndSelect('version.heritage', 'heritage')
      .leftJoinAndSelect('heritage.field', 'field')
      .leftJoinAndSelect('version.media', 'media');

    // 3. Điều kiện lọc Search (Tên hoặc Mã di sản)
    if (filters.search) {
      const keyword = `%${filters.search.trim().toLowerCase()}%`;
      query.andWhere(
        '(LOWER(heritage.name) LIKE :search OR LOWER(heritage.heritageCode) LIKE :search)',
        { search: keyword }
      );
    }

    // 4. Điều kiện lọc Location (Tỉnh / Huyện / Xã) - Đã sửa AS TEXT -> AS CHAR cho MySQL
    if (filters.location) {
      const locKeyword = `%${filters.location.trim().toLowerCase()}%`;
      query.andWhere(
        'LOWER(CAST(heritage.location AS CHAR)) LIKE :location',
        { location: locKeyword }
      );
    }

    // 5. Lọc theo ID Loại hình Di sản (Field ID)
    if (filters.fieldId) {
      query.andWhere('heritage.fieldId = :fieldId', { fieldId: filters.fieldId });
    }

    // 6. Lọc theo Mã loại hình Di sản (Field Code) - Đã sửa AS TEXT -> AS CHAR cho MySQL
    if (filters.fieldCode) {
      const cleanCode = filters.fieldCode.trim().toLowerCase();
      query.andWhere(
        '(TRIM(LOWER(field.code)) = :fieldCode OR LOWER(CAST(version.canonicalData AS CHAR)) LIKE :fieldCodeMatch)',
        {
          fieldCode: cleanCode,
          fieldCodeMatch: `%"code":"${cleanCode}"%`
        }
      );
    }

    // 7. 🟢 Lọc theo khoảng Ngày ghi danh (recognizedAt) hoặc Ngày tạo phiên bản (createdAt)
    if (filters.fromDate) {
      query.andWhere(
        '(heritage.recognizedAt >= :fromDate OR version.createdAt >= :fromDate)',
        { fromDate: new Date(filters.fromDate) }
      );
    }

    if (filters.toDate) {
      query.andWhere(
        '(heritage.recognizedAt <= :toDate OR version.createdAt <= :toDate)',
        { toDate: new Date(filters.toDate) }
      );
    }

    // 8. Thêm Sắp xếp, Skip, Take (Limit/Offset)
    query
      .orderBy('version.createdAt', 'DESC')
      .skip(skip)
      .take(limit);

    // 9. Thực thi Query
    const [versions, total] = await query.getManyAndCount();

    // 10. Parse và chuẩn hóa dữ liệu Media
    const items = versions.map((v) => {
      if (v.media && v.media.length > 0) {
        v.media.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      }

      const canonical =
        typeof v.canonicalData === 'string'
          ? JSON.parse(v.canonicalData)
          : v.canonicalData;

      const mediaList =
        v.media && v.media.length > 0
          ? v.media.map((m) => ({
            id: m.id,
            type: m.type,
            url: m.url,
            thumbnailUrl: m.thumbnailUrl || m.url,
            caption: m.caption,
            cid: m.cid,
            order: m.order,
            fileSize: m.fileSize,
          }))
          : (canonical?.media || []).map((m: any) => {
            const fallbackUrl = m.url || (m.cid ? `${this.IPFS_GATEWAY}/${m.cid}` : '');
            return {
              type: m.type,
              url: fallbackUrl,
              thumbnailUrl: m.thumbnailUrl || fallbackUrl,
              caption: m.caption,
              cid: m.cid,
              order: m.order,
            };
          });

      return {
        ...v,
        canonicalData: canonical,
        mediaList,
      };
    });

    const totalPages = Math.ceil(total / limit);

    return {
      items,
      total,
      page,
      limit,
      totalPages,
    };
  }

  // Lấy chi tiết phiên bản theo ID (kèm relation version.media)
  static async getVersionById(versionId: string) {
    const version = await this.versionRepo
      .createQueryBuilder('version')
      .leftJoinAndSelect('version.media', 'media')
      .where('version.heritageId = :versionId', { versionId })
      .addOrderBy('media.order', 'ASC')
      .getOne();

    if (!version) return null;

    // Parse Canonical Data nếu đang ở dạng chuỗi JSON
    const canonical = typeof version.canonicalData === 'string'
      ? JSON.parse(version.canonicalData)
      : version.canonicalData;

    // Xử lý ưu tiên danh sách Media từ relation version.media (Cloudinary)
    const mediaList = (version.media && version.media.length > 0)
      ? version.media.map((m) => ({
        id: m.id,
        type: m.type,
        url: m.url,
        thumbnailUrl: m.thumbnailUrl || m.url, // Ưu tiên thumbnailUrl Cloudinary
        caption: m.caption,
        cid: m.cid,
        order: m.order,
        fileSize: m.fileSize,
      }))
      : (canonical?.media || []).map((m: any) => {
        const fallbackUrl = m.url || (m.cid ? `${this.IPFS_GATEWAY}/${m.cid}` : '');
        return {
          type: m.type,
          url: fallbackUrl,
          thumbnailUrl: m.thumbnailUrl || fallbackUrl,
          caption: m.caption,
          cid: m.cid,
          order: m.order,
        };
      });

    return {
      ...version,
      canonicalData: canonical,
      mediaList,
    };
  }
}
