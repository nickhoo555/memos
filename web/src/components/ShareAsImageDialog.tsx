import { Button, IconButton } from "@mui/joy";
import { snapdom } from "@zumer/snapdom";
import { Download, QrCode, X } from "lucide-react";
import { observer } from "mobx-react-lite";
import QRCode from "qrcode";
import React, { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { memoStore, userStore } from "@/store/v2";
import { Memo } from "@/types/proto/api/v1/memo_service";
import { cn } from "@/utils";
import { useTranslate } from "@/utils/i18n";
import { generateDialog } from "./Dialog";
import UserAvatar from "./UserAvatar";

const MIN_CARD_WIDTH = 400;
const MAX_CARD_WIDTH = 900;
const CARD_PADDING = 24;

interface Props extends DialogProps {
  memo: Memo;
}

const ShareAsImageDialog: React.FC<Props> = observer(({ destroy, memo }: Props) => {
  const t = useTranslate();
  const cardRef = useRef<HTMLDivElement>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>("");

  // 获取用户信息
  const user = userStore.getUserByName(memo.creator);
  const memoUrl = `${window.location.origin}/${memo.name}`;

  // 生成二维码
  useEffect(() => {
    const generateQRCode = async () => {
      try {
        const dataUrl = await QRCode.toDataURL(memoUrl, {
          width: 120,
          margin: 1,
          color: {
            dark: "#1f2937",
            light: "#ffffff",
          },
        });
        setQrCodeDataUrl(dataUrl);
      } catch (error) {
        console.error("生成二维码失败:", error);
      }
    };
    generateQRCode();
  }, [memoUrl]);

  // 格式化时间
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("zh-CN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(date);
  };

  // 提取memo中的图片
  const extractImages = (content: string): string[] => {
    const imageRegex = /!\[.*?\]\((.*?)\)/g;
    const images: string[] = [];
    let match;
    
    while ((match = imageRegex.exec(content)) !== null) {
      images.push(match[1]);
    }
    
    return images;
  };

  // 处理memo内容，智能截断并去除复杂格式
  const formatMemoContent = (content: string) => {
    // 移除复杂的markdown语法，保留基本格式
    let formatted = content
      .replace(/```[\s\S]*?```/g, "[代码块]") // 移除代码块
      .replace(/!\[.*?\]\(.*?\)/g, "") // 移除图片markdown，图片将单独处理
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // 移除链接，保留文本
      .replace(/#{1,6}\s/g, "") // 移除标题标记
      .replace(/\*\*(.*?)\*\*/g, "$1") // 移除粗体标记
      .replace(/\*(.*?)\*/g, "$1") // 移除斜体标记
      .replace(/`([^`]+)`/g, "$1") // 移除行内代码标记
      .trim();

    // 智能长度限制 - 根据内容长度动态调整，支持最长8192字符
    let maxLength: number;
    if (formatted.length <= 1500) {
      maxLength = formatted.length; // 短文完整显示
    } else if (formatted.length <= 3000) {
      maxLength = Math.min(2000, formatted.length); // 中长文适度截断
    } else {
      maxLength = Math.min(2500, formatted.length); // 长文保留核心内容
    }
    
    if (formatted.length > maxLength) {
      // 尝试在句号、感叹号或问号处截断
      const sentences = formatted.substring(0, maxLength);
      const lastSentenceEnd = Math.max(
        sentences.lastIndexOf('。'),
        sentences.lastIndexOf('！'),
        sentences.lastIndexOf('？'),
        sentences.lastIndexOf('.'),
        sentences.lastIndexOf('!'),
        sentences.lastIndexOf('?')
      );
      
      if (lastSentenceEnd > maxLength * 0.7) {
        // 如果找到合适的句子结尾且不会截断太多内容
        formatted = sentences.substring(0, lastSentenceEnd + 1) + "...";
      } else {
        // 否则直接截断并添加省略号
        formatted = sentences + "...";
      }
    }

    return formatted;
  };

  const handleDownload = useCallback(async () => {
    if (!cardRef.current) return;

    setIsGenerating(true);
    try {
      // 使用 @zumer/snapdom 生成图片
      const timestamp = memo.displayTime ? new Date(memo.displayTime).getTime() : memo.createTime ? new Date(memo.createTime).getTime() : Date.now();
      
      await snapdom.download(cardRef.current, {
        format: 'png',
        filename: `memo-share-${timestamp}`,
        backgroundColor: 'transparent', // 设置背景色为卡片的背景色
      });

      toast.success("图片已保存");
    } catch (error) {
      console.error("生成图片失败:", error);
      toast.error("生成图片失败");
    } finally {
      setIsGenerating(false);
    }
  }, [memo]);

  const formattedContent = formatMemoContent(memo.content);
  const memoImages = extractImages(memo.content);


  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* 对话框头部 */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">分享为图片</h2>
          <IconButton size="sm" variant="plain" onClick={destroy}>
            <X className="w-5 h-5" />
          </IconButton>
        </div>

        {/* 卡片预览区域 */}
        <div className="p-6">
          <div className="flex justify-center mb-6">
            <div className="p-2 "  ref={cardRef}>
              <div
              
              className="shadow-lg rounded-3xl"
              style={{
                width: `${Math.min(Math.max(Math.sqrt(formattedContent.length) * 25 + 350, MIN_CARD_WIDTH), MAX_CARD_WIDTH)}px`,
                padding: `${CARD_PADDING * 1.5}px`,
                background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
                color: '#ffffff',
              }}
            >
              {/* 用户信息 */}
              <div className="flex items-center mb-8">
                <div 
                  className="w-10 h-10 mr-2 rounded-full overflow-hidden"
                  style={{
                    border: '3px solid rgba(255, 255, 255, 0.1)',
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  }}
                >
                  <UserAvatar
                    avatarUrl={user?.avatarUrl}
                    className="w-full h-full"
                  />
                </div>
                <div>
                  <div 
                    className="font-semibold text-xl"
                    style={{ color: '#ffffff' }}
                  >
                    {user?.nickname || user?.username || "匿名用户"}
                  </div>
                </div>
              </div>

              {/* Memo内容 */}
              <div className="mb-12">
                <div 
                  className="px-2 text-lg leading-relaxed whitespace-pre-wrap break-words"
                  style={{ 
                    color: '#e2e8f0',
                    lineHeight: '1.8'
                  }}
                >
                  {formattedContent}
                </div>
                
                {/* 图片展示区域 */}
                {memoImages.length > 0 && (
                  <div className="mt-6 px-2">
                    <div className="grid gap-3" style={{
                      gridTemplateColumns: memoImages.length === 1 ? '1fr' : 
                                           memoImages.length === 2 ? 'repeat(2, 1fr)' : 
                                           'repeat(3, 1fr)'
                    }}>
                      {memoImages.slice(0, 6).map((imageUrl, index) => (
                        <div
                          key={index}
                          className="overflow-hidden"
                          style={{
                            borderRadius: '12px',
                            maxHeight: memoImages.length === 1 ? '300px' : '150px',
                            backgroundColor: 'rgba(255, 255, 255, 0.05)',
                          }}
                        >
                          <img
                            src={imageUrl}
                            alt={`memo image ${index + 1}`}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              borderRadius: '12px',
                            }}
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.style.display = 'none';
                            }}
                          />
                        </div>
                      ))}
                      {memoImages.length > 6 && (
                        <div
                          className="flex items-center justify-center"
                          style={{
                            borderRadius: '12px',
                            backgroundColor: 'rgba(255, 255, 255, 0.1)',
                            color: 'rgba(255, 255, 255, 0.7)',
                            fontSize: '14px',
                            minHeight: '150px',
                          }}
                        >
                          +{memoImages.length - 6} 张图片
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* 底部 - 标识和二维码 */}
              <div className="flex items-center justify-between">
                <div className="flex flex-col">
                  <div 
                    className="text-sm"
                    style={{ 
                      color: 'rgba(255, 255, 255, 0.5)',
                      fontSize: '14px'
                    }}
                  >
                    {memo.displayTime ? formatDate(memo.displayTime) : memo.createTime ? formatDate(memo.createTime) : ""}
                  </div>
                  <div 
                    className="text-sm mb-1"
                    style={{ 
                      color: 'rgba(255, 255, 255, 0.6)',
                      fontSize: '14px'
                    }}
                  >
                    Via Memos
                  </div>
                </div>
                {qrCodeDataUrl && (
                  <div 
                    className="rounded-lg p-1"
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 1)',
                    }}
                  >
                    <img src={qrCodeDataUrl} alt="QR Code" className="w-12 h-12" />
                  </div>
                )}
              </div>
            </div>
            </div>
          </div>

          {/* 操作按钮 */}
          <div className="flex justify-center">
            <Button
              onClick={handleDownload}
              disabled={isGenerating}
              startDecorator={<Download className="w-4 h-4" />}
              loading={isGenerating}
              size="lg"
            >
              {isGenerating ? "生成中..." : "下载图片"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
});

export default function showShareAsImageDialog(memo: Memo): void {
  generateDialog(
    {
      className: "share-as-image-dialog",
      dialogName: "share-as-image-dialog",
    },
    ShareAsImageDialog,
    { memo }
  );
} 