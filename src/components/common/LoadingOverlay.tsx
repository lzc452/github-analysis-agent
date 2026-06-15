import { Spin } from 'antd';

interface LoadingOverlayProps {
  visible: boolean;
  message?: string;
}

export default function LoadingOverlay({ visible, message }: LoadingOverlayProps) {
  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/30 backdrop-blur-sm">
      <Spin size="large" />
      {message && (
        <p className="mt-4 text-white text-sm font-medium">{message}</p>
      )}
    </div>
  );
}
