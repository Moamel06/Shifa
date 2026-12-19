import React from 'react';
import {
  Clock,
  Coffee,
  Hand,
  MessageCircle,
  MessagesSquare,
  Zap,
} from 'lucide-react';

interface LevelIconProps {
  name: string;
  className?: string;
}

export const LevelIcon: React.FC<LevelIconProps> = ({
  name,
  className = 'w-6 h-6',
}) => {
  switch (name) {
    case 'hand-wave':
      return <Hand className={className} />;
    case 'message-circle':
      return <MessageCircle className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'clock':
      return <Clock className={className} />;
    case 'coffee':
      return <Coffee className={className} />;
    case 'messages-square':
      return <MessagesSquare className={className} />;
    default:
      return <Hand className={className} />;
  }
};
