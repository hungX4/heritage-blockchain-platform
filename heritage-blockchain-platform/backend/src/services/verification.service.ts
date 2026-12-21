import { AppDataSource } from '../config/database.js';
import { Heritage } from '../models/heritage.model.js';
import { Expert } from '../models/expert.model.js';
import { Verification } from '../models/verification.model.js';
import { HeritageStatus } from '../types/enums/heritage.enum.js';
import { VerificationStatus } from '../types/enums/verification.enum.js';

export class VerificationService {
  private static heritageRepo = AppDataSource.getRepository(Heritage);
  private static expertRepo = AppDataSource.getRepository(Expert);
  private static verificationRepo = AppDataSource.getRepository(Verification);

  /**
   * =======================================================
   * BƯỚC 4: THUẬT TOÁN MATCHING & TỰ ĐỘNG GÁN 5 CHUYÊN GIA
   * =======================================================
   * Được gọi ngay khi hồ sơ chuyển sang trạng thái SUBMITTED
   */
  static async autoAssignExperts(
    heritageId: string,
    requiredExperts: number,
  ) {
    if (requiredExperts < 1) {
      throw new Error('INVALID_EXPERT_COUNT');
    }
    const heritage = await this.heritageRepo.findOne({
      where: { id: heritageId },
    });

    if (!heritage) {
      throw new Error('HERITAGE_NOT_FOUND');
    }

    // Không cho giao lại nếu Heritage đang được thẩm định
    if (heritage.status === HeritageStatus.UNDER_REVIEW) {
      throw new Error('HERITAGE_ALREADY_UNDER_REVIEW');
    }

    // 1. Tìm expert đúng chuyên môn
    const matchedExperts = await this.expertRepo
      .createQueryBuilder('expert')
      .innerJoin(
        'expert.specializationMappings',
        'specMapping',
      )
      .innerJoin(
        'specMapping.specialization',
        'spec',
      )
      .innerJoin(
        'spec.fieldMappings',
        'fieldMapping',
      )
      .where(
        'fieldMapping.fieldId = :fieldId',
        {
          fieldId: heritage.fieldId,
        },
      )
      .distinct(true)
      .orderBy('RAND()')
      .limit(requiredExperts)
      .getMany();

    // 2. Không đủ expert phù hợp thì KHÔNG giao task
    if (matchedExperts.length < requiredExperts) {
      throw new Error(
        `NOT_ENOUGH_MATCHED_EXPERTS: Required ${requiredExperts}, found ${matchedExperts.length}`,
      );
    }

    // 3. Tạo verification task
    const verifications = matchedExperts.map(
      expert =>
        this.verificationRepo.create({
          heritageId: heritage.id,
          expertId: expert.id,
          status: VerificationStatus.PENDING,
        }),
    );

    await this.verificationRepo.save(verifications);

    // 4. Update Heritage
    heritage.status = HeritageStatus.UNDER_REVIEW;

    await this.heritageRepo.save(heritage);

    return {
      message: `Đã phân công thành công ${matchedExperts.length} chuyên gia thẩm định`,
      totalExperts: matchedExperts.length,
      expertIds: matchedExperts.map(
        expert => expert.id,
      ),
    };
  }

  /**
   * =======================================================
   * BƯỚC 5: LOGIC BÌNH CHỌN & XỬ LÝ QUY TẮC 3/5
   * =======================================================
   * Được gọi khi Chuyên gia gửi đánh giá (APPROVED hoặc REJECTED)
   */
  static async submitVote(params: {
    verificationId: string;
    expertId: string;
    status:
    | VerificationStatus.APPROVED
    | VerificationStatus.REJECTED
    | VerificationStatus.ABSTAINED;
    notes?: string;
  }) {
    const { verificationId, expertId, status, notes } = params;

    return AppDataSource.transaction(async (transactionalEntityManager) => {
      const verificationRepo = transactionalEntityManager.getRepository(Verification);
      const heritageRepo = transactionalEntityManager.getRepository(Heritage);

      // 1. Tìm verification đúng của expert này
      const verification = await verificationRepo.findOne({
        where: {
          id: verificationId,
          expertId,
        },
      });

      if (!verification) {
        console.warn(
          `[WARN] [SUBMIT_VOTE] Unauthorized or not found | VerificationID: ${verificationId} | ExpertID: ${expertId}`
        );
        throw new Error('VERIFICATION_NOT_FOUND_OR_UNAUTHORIZED');
      }

      // 2. Check expert đã vote chưa
      if (verification.status !== VerificationStatus.PENDING) {
        console.warn(
          `[WARN] [SUBMIT_VOTE] Duplicate vote attempt | VerificationID: ${verificationId} | ExpertID: ${expertId} | CurrentStatus: ${verification.status}`
        );
        throw new Error('VOTE_ALREADY_SUBMITTED');
      }

      // 3. Lock Heritage để tránh race condition khi 2 expert bấm vote cùng lúc
      const heritage = await heritageRepo
        .createQueryBuilder('heritage')
        .setLock('pessimistic_write')
        .where('heritage.id = :heritageId', {
          heritageId: verification.heritageId,
        })
        .getOne();

      if (!heritage) {
        console.error(
          `[ERROR] [SUBMIT_VOTE] Heritage not found | HeritageID: ${verification.heritageId} | VerificationID: ${verificationId}`
        );
        throw new Error('HERITAGE_NOT_FOUND');
      }

      // 4. Check Heritage đã finalize hoặc chưa ở trạng thái chờ duyệt
      if (
        heritage.status === HeritageStatus.VERIFIED ||
        heritage.status === HeritageStatus.REJECTED
      ) {
        console.warn(
          `[WARN] [SUBMIT_VOTE] Heritage already finalized | HeritageID: ${heritage.id} | Status: ${heritage.status}`
        );
        throw new Error('HERITAGE_ALREADY_FINALIZED');
      }

      // 5. Lưu phiếu vote của expert
      verification.status = status;
      verification.notes = notes?.trim() || undefined;
      await verificationRepo.save(verification);

      console.info(
        `[INFO] [SUBMIT_VOTE] Vote recorded | HeritageID: ${heritage.id} | VerificationID: ${verification.id} | ExpertID: ${expertId} | Vote: ${status}`
      );

      // 6. Lấy toàn bộ phiếu của hồ sơ này
      const allVotes = await verificationRepo.find({
        where: {
          heritageId: verification.heritageId,
        },
      });

      const totalAssigned = allVotes.length;
      const approvedCount = allVotes.filter((v) => v.status === VerificationStatus.APPROVED).length;
      const rejectedCount = allVotes.filter((v) => v.status === VerificationStatus.REJECTED).length;
      const abstainedCount = allVotes.filter((v) => v.status === VerificationStatus.ABSTAINED).length;
      const completedCount = approvedCount + rejectedCount + abstainedCount;

      // 7. Chưa đủ tất cả expert hoàn thành -> giữ nguyên trạng thái chờ
      if (completedCount < totalAssigned) {
        console.info(
          `[INFO] [SUBMIT_VOTE] Waiting for remaining experts | HeritageID: ${heritage.id} | Progress: ${completedCount}/${totalAssigned} (A:${approvedCount}, R:${rejectedCount}, AB:${abstainedCount})`
        );

        return {
          currentApproved: approvedCount,
          currentRejected: rejectedCount,
          currentAbstained: abstainedCount,
          totalAssigned,
          completedCount,
          heritageStatus: heritage.status,
          isFinalized: false,
        };
      }

      // 8. Tất cả expert đã vote -> Tính kết quả dựa trên số phiếu hợp lệ (bỏ qua ABSTAINED)
      const validVotes = approvedCount + rejectedCount;

      // Nếu tất cả đều bỏ phiếu trắng -> Không đủ cơ sở thẩm định, không tự ý reject
      if (validVotes === 0) {
        console.warn(
          `[WARN] [SUBMIT_VOTE] All experts abstained, awaiting admin reassignment | HeritageID: ${heritage.id} | TotalAbstained: ${abstainedCount}`
        );

        return {
          currentApproved: approvedCount,
          currentRejected: rejectedCount,
          currentAbstained: abstainedCount,
          totalAssigned,
          completedCount,
          heritageStatus: heritage.status, // Giữ nguyên SUBMITTED
          isFinalized: false,
          needsReassignment: true,
        };
      }

      // Quy tắc đa số quá bán (> 50% phiếu hợp lệ đồng ý):
      // - 1/1 APPROVED -> 1 > 0 -> VERIFIED
      // - 2/2 APPROVED -> 2 > 0 -> VERIFIED
      // - 1 APPROVED, 1 REJECTED -> 1 > 1 (false) -> REJECTED
      // - 2 APPROVED, 1 REJECTED -> 2 > 1 -> VERIFIED
      // - 1 APPROVED, 2 ABSTAINED -> validVotes = 1, 1 > 0 -> VERIFIED
      const finalResult =
        approvedCount > rejectedCount
          ? HeritageStatus.VERIFIED
          : HeritageStatus.REJECTED;

      // 9. Cập nhật trạng thái cuối cùng cho Heritage
      heritage.status = finalResult;
      await heritageRepo.save(heritage);

      console.info(
        `[INFO] [SUBMIT_VOTE] Heritage finalized | HeritageID: ${heritage.id} | Code: ${heritage.heritageCode} | Result: ${finalResult} | Votes(A:${approvedCount}, R:${rejectedCount}, AB:${abstainedCount})`
      );

      return {
        currentApproved: approvedCount,
        currentRejected: rejectedCount,
        currentAbstained: abstainedCount,
        totalAssigned,
        completedCount,
        heritageStatus: heritage.status,
        isFinalized: true,
      };
    });
  }

  /**
   * Lấy danh sách nhiệm vụ thẩm định của Chuyên gia
   */
  static async getAssignmentsByExpert(expertId: string) {
    const assignments = await this.verificationRepo.find({
      where: { expertId },
      relations: ['heritage', 'heritage.media'],
      order: { createdAt: 'DESC' },
    });

    return assignments.map((item) => {
      if (item.heritage?.media) {
        item.heritage.media.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      }
      return item;
    });
  }

  /**
   * Lấy danh sách phiếu thẩm định theo Mã di sản
   */
  static async getVerificationsByHeritage(heritageId: string) {
    return this.verificationRepo.find({
      where: { heritageId },
      relations: ['expert'],
      order: { createdAt: 'ASC' },
    });
  }
}
