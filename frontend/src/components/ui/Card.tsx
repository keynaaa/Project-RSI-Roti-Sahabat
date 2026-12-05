import React from 'react';
import { cn } from '@/lib/utils';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'white' | 'lavender';
}

export function Card({ className, variant = 'white', children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-3xl transition-all duration-200 border',
        variant === 'lavender'
          ? 'bg-tertiary border-tertiary-dark'
          : 'bg-white border-tertiary-dark shadow-sm hover:shadow-md',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
