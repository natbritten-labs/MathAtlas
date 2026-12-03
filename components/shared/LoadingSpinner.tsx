'use client';

interface LoadingSpinnerProps {
  /** Text to display below the spinner */
  text?: string;
  /** Size variant */
  size?: 'sm' | 'md' | 'lg';
  /** Whether to show on dark background (for 3D canvas fallbacks) */
  dark?: boolean;
}

/**
 * Animated loading spinner with optional text
 * Used as Suspense fallback for 3D components and async content
 */
function LoadingSpinner({
  text,
  size = 'md',
  dark = false
}: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: 'w-5 h-5 border-2',
    md: 'w-8 h-8 border-2',
    lg: 'w-12 h-12 border-3',
  };

  const textSizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base',
  };

  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${dark ? 'text-white' : 'text-gray-600 dark:text-gray-300'}`}>
      <div
        className={`${sizeClasses[size]} rounded-full border-gray-300 dark:border-gray-600 border-t-blue-500 dark:border-t-blue-400 animate-spin`}
      />
      {text && (
        <p className={`${textSizeClasses[size]} animate-pulse-subtle`}>
          {text}
        </p>
      )}
    </div>
  );
}

/**
 * Full-height loading container for 3D canvas fallbacks
 */
export function Canvas3DFallback({ text = 'Loading visualization...' }: { text?: string }) {
  return (
    <div className="flex items-center justify-center h-full bg-gray-900 rounded-lg">
      <LoadingSpinner text={text} dark />
    </div>
  );
}
