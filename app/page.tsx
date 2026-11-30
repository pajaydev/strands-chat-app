'use client';

import dynamic from 'next/dynamic';

// The whole app lives in the browser: keys, history and the agent itself. Skipping server
// rendering lets it read browser storage on its first render.
const ChatApp = dynamic(() => import('@/components/ChatApp'), { ssr: false });

export default function Home() {
  return <ChatApp />;
}
