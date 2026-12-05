import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Mail, FileText, UploadCloud, Loader2, X, CheckCircle2 } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { documentUploadApi } from '../api/media.api';
import { OrganizationFormValues, organizationSchema } from '../types/organization';
import toast from 'react-hot-toast';

export default function CreateOrganizationPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
    reset,
  } = useForm<OrganizationFormValues>({
    resolver: zodResolver(organizationSchema),
    defaultValues: {
      legalDocuments: [],
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;

    const newFiles = Array.from(e.target.files);
    const updatedFiles = [...selectedFiles, ...newFiles];
    if (updatedFiles.length > 3) {
      toast.error('Bạn chỉ có thể tải tối đa 3 tệp.');
      updatedFiles.splice(3);
    }

    setSelectedFiles(updatedFiles);
    setValue('legalDocuments', updatedFiles, { shouldValidate: true });
  };

  const removeFile = (indexToRemove: number) => {
    const updatedFiles = selectedFiles.filter((_, index) => index !== indexToRemove);
    setSelectedFiles(updatedFiles);
    setValue('legalDocuments', updatedFiles, { shouldValidate: true });
  };

  const onSubmit = async (data: OrganizationFormValues) => {
    try {
      setIsSubmitting(true);
      setSuccessMessage('');

      const fileUrls = await documentUploadApi.uploadMany(selectedFiles);

      const payload = {
        name: data.name,
        description: data.description,
        contactEmail: data.contactEmail,
        legalDocumentUrls: fileUrls,
      };

      await axiosClient.post('/organization/request', payload);

      setSuccessMessage('Gửi yêu cầu thành công! Vui lòng chờ System Admin phê duyệt.');
      toast.success('Gửi yêu cầu đăng ký tổ chức thành công!');
      reset();
      setSelectedFiles([]);
    } catch (error: any) {
      console.error(error);
      const errorMsg = error.response?.data?.message || 'Có lỗi xảy ra khi gửi yêu cầu';
      toast.error(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-3xl px-6 py-8">
        <div className="mb-8 border-b border-neutral-200 pb-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-red-700">
            Hồ sơ đơn vị
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-neutral-900">
            Đăng ký Tổ chức mới
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Cung cấp thông tin pháp lý để tham gia vào mạng lưới thẩm định di sản.
          </p>
        </div>

        {successMessage && (
          <div className="mb-6 flex items-center gap-2.5 rounded-md border border-neutral-900 bg-neutral-50 px-4 py-3 text-sm font-medium text-neutral-900">
            <CheckCircle2 size={18} className="flex-shrink-0 text-red-700" />
            <span>{successMessage}</span>
          </div>
        )}

        <div className="rounded-lg border border-neutral-200 bg-white p-6 sm:p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Tên Tổ chức */}
            <div>
              <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-700">
                <Building2 size={14} className="text-neutral-400" />
                Tên tổ chức
              </label>
              <input
                {...register('name')}
                type="text"
                placeholder="VD: Bảo tàng Lịch sử Quốc gia"
                className="w-full rounded-md border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
              />
              {errors.name && (
                <p className="mt-1.5 text-xs text-red-700">{errors.name.message}</p>
              )}
            </div>

            {/* Email Liên hệ */}
            <div>
              <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-700">
                <Mail size={14} className="text-neutral-400" />
                Email cơ quan (.gov.vn, .edu.vn, .org.vn)
              </label>
              <input
                {...register('contactEmail')}
                type="email"
                placeholder="lienhe@baotanglichsu.gov.vn"
                className="w-full rounded-md border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
              />
              {errors.contactEmail && (
                <p className="mt-1.5 text-xs text-red-700">{errors.contactEmail.message}</p>
              )}
            </div>

            {/* Mô tả */}
            <div>
              <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-700">
                <FileText size={14} className="text-neutral-400" />
                Mô tả tổ chức
              </label>
              <textarea
                {...register('description')}
                rows={4}
                placeholder="Giới thiệu sơ lược về tổ chức, chức năng, nhiệm vụ..."
                className="w-full rounded-md border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
              />
              {errors.description && (
                <p className="mt-1.5 text-xs text-red-700">{errors.description.message}</p>
              )}
            </div>

            {/* Minh chứng pháp lý */}
            <div>
              <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-700">
                <UploadCloud size={14} className="text-neutral-400" />
                Minh chứng pháp lý (Tối đa 3 file ảnh/PDF)
              </label>

              <label className="flex h-32 w-full cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-neutral-300 bg-neutral-50 transition-colors hover:border-neutral-900 hover:bg-neutral-100/70">
                <div className="flex flex-col items-center justify-center px-4 text-center">
                  <UploadCloud size={22} className="mb-2 text-neutral-500" />
                  <p className="text-sm text-neutral-600">
                    <span className="font-semibold text-neutral-900">Nhấn để chọn tệp</span> hoặc kéo thả vào đây
                  </p>
                  <p className="mt-1 text-xs text-neutral-400">
                    JPG, PNG, PDF • Tối đa 5 MB/tệp ({selectedFiles.length}/3 đã chọn)
                  </p>
                </div>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg, image/png, application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                  disabled={selectedFiles.length >= 3 || isSubmitting}
                />
              </label>

              {selectedFiles.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-3">
                  {selectedFiles.map((file, index) => (
                    <div
                      key={index}
                      className="relative h-24 w-24 overflow-hidden rounded-md border border-neutral-200 bg-neutral-50"
                    >
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        className="absolute right-1 top-1 z-10 rounded bg-neutral-900/90 p-1 text-white transition-colors hover:bg-red-700"
                      >
                        <X size={12} />
                      </button>

                      {file.type.includes('image') ? (
                        <img
                          src={URL.createObjectURL(file)}
                          alt={`preview-${index}`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center p-2 text-neutral-600">
                          <FileText size={22} className="text-red-700" />
                          <span className="mt-1 w-full truncate text-center text-[10px] font-medium">
                            {file.name}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {errors.legalDocuments && (
                <p className="mt-1.5 text-xs text-red-700">
                  {errors.legalDocuments.message?.toString()}
                </p>
              )}
              <p className="mt-2 text-xs text-neutral-500">
                Yêu cầu bản scan có mộc đỏ: Quyết định thành lập, Giấy phép hoạt động...
              </p>
            </div>

            {/* Nút Submit */}
            <div className="border-t border-neutral-200 pt-5">
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-red-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-800 disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Đang xử lý dữ liệu...
                  </>
                ) : (
                  'Gửi yêu cầu phê duyệt'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
