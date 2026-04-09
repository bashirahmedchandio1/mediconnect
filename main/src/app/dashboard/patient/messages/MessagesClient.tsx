"use client";

import {
  useCreateChatClient,
  Chat,
  Channel,
  ChannelHeader,
  ChannelList,
  MessageInput,
  MessageList,
  Thread,
  Window,
} from "stream-chat-react";
import "stream-chat-react/dist/css/v2/index.css";
import { MessageSquare, Loader2 } from "lucide-react";

interface MessagesClientProps {
  apiKey: string;
  userId: string;
  userName: string;
  userImage?: string | null;
}

export default function MessagesClient({
  apiKey,
  userId,
  userName,
  userImage,
}: MessagesClientProps) {
  // tokenProvider is called by the SDK automatically — handles token refresh on expiry
  const tokenProvider = async () => {
    const res = await fetch("/api/messages/token");
    if (!res.ok) throw new Error("Failed to get chat token");
    const { token } = await res.json();
    return token as string;
  };

  // useCreateChatClient manages the full connect/disconnect lifecycle correctly,
  // including React StrictMode (which would double-invoke effects with the old pattern).
  const client = useCreateChatClient({
    apiKey,
    tokenOrProvider: apiKey ? tokenProvider : "",
    userData: { id: userId, name: userName, image: userImage ?? undefined },
  });

  if (!apiKey) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <MessageSquare className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400 text-sm">Messaging is not configured.</p>
        </div>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-teal-500 mx-auto mb-2" />
          <p className="text-sm text-gray-400">Connecting to messaging…</p>
        </div>
      </div>
    );
  }

  const filters = { type: "messaging" as const, members: { $in: [userId] } };
  const sort = { last_message_at: -1 } as const;
  const options = { limit: 20, presence: true, state: true };

  return (
    <div className="h-[calc(100vh-120px)] flex overflow-hidden rounded-xl border border-gray-100 mx-6 mb-6 bg-white">
      {/* str-chat__theme-light is the correct V2 light theme class */}
      <Chat client={client} theme="str-chat__theme-light">
        <div className="flex w-full h-full">
          {/* Channel list sidebar */}
          <div className="w-72 shrink-0 border-r border-gray-100 overflow-y-auto">
            <div className="px-4 py-3 border-b border-gray-100">
              <h3 className="font-semibold text-gray-900 text-sm">Conversations</h3>
            </div>
            <ChannelList
              filters={filters}
              sort={sort}
              options={options}
              showChannelSearch
              EmptyStateIndicator={() => (
                <div className="p-6 text-center">
                  <MessageSquare className="w-8 h-8 text-gray-200 mx-auto mb-2" />
                  <p className="text-xs text-gray-400">
                    No conversations yet. Book an appointment to start messaging your doctor.
                  </p>
                </div>
              )}
            />
          </div>

          {/* Chat window */}
          <div className="flex-1 flex flex-col min-w-0">
            <Channel>
              <Window>
                <ChannelHeader />
                <MessageList />
                <MessageInput focus />
              </Window>
              <Thread />
            </Channel>
          </div>
        </div>
      </Chat>
    </div>
  );
}
