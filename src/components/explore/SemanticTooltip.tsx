import { Tooltip } from 'antd';
import type { TooltipProps } from 'antd';

interface SemanticTooltipProps {
  title: string | React.ReactNode;
  children: React.ReactNode;
  description?: string;
}

export default function SemanticTooltip({
  title,
  children,
  description,
}: SemanticTooltipProps) {
  const tooltipTitle = description ? (
    <div>
      <div className="font-medium text-xs mb-1">{title}</div>
      <div className="text-xs opacity-80">{description}</div>
    </div>
  ) : (
    title
  );

  return (
    <Tooltip title={tooltipTitle} mouseEnterDelay={0.3} placement="right">
      {children}
    </Tooltip>
  );
}
