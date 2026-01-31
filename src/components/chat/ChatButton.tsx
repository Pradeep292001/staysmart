'use client';

interface ChatButtonProps {
  onClick: () => void;
  isOpen: boolean;
}

export default function ChatButton({ onClick, isOpen }: ChatButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full shadow-lg transition-all duration-200 flex items-center justify-center ${
        isOpen
          ? 'bg-gray-600 hover:bg-gray-700 scale-0 opacity-0'
          : 'bg-blue-600 hover:bg-blue-700 scale-100 opacity-100'
      }`}
      aria-label="Open chat assistant"
    >
      <svg
        className="w-6 h-6 text-white"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
        />
      </svg>

      {/* Pulse animation */}
      <span className="absolute w-full h-full rounded-full bg-blue-600 animate-ping opacity-20" />
    </button>
  );
}
