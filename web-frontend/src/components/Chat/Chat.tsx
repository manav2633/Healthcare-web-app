"use client";

import { useState, useEffect, useRef } from "react";
import { fetcher } from "@/services/fetcher";
import { useUserStore } from "@/stores/user-store";
import { toast } from "react-toastify";

// Types
interface Participant {
  id: number;
  chatId: number;
  userId: number;
  role: string;
  status: string;
  joinedAt: string;
  visibleFromMessageId: number | null;
}

interface Chat {
  id: number;
  consultationType: string;
  appointmentId: number | null;
  admissionId: number | null;
  chatCreatedBy: number;
  status: string;
  createdAt: string;
  updatedAt: string;
  unreadCount?: number;
  lastMessage?: string;
  lastMessageAt?: string;
}

interface Message {
  id: number;
  chatId: number;
  senderId: number;
  messageType: string;
  status: string;
  parentMessageId: number | null;
  messageText: string | null;
  fileUrl: string | null;
  fileName: string | null;
  mimeType: string | null;
  payload: string | null;
  createdAt: string;
}

interface ChatProps {
  appointmentId?: number;
  admissionId?: number;
  consultationType: "OPD" | "IPD" | "TELE";
  patientId: number;
  doctorId: number;
}

export default function Chat({
  appointmentId,
  admissionId,
  consultationType,
  patientId,
  doctorId,
}: ChatProps) {
  const user = useUserStore((state) => state.user);
  const [chat, setChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [messageText, setMessageText] = useState("");
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Initialize chat
  useEffect(() => {
    initializeChat();
  }, [appointmentId, admissionId]);

  const initializeChat = async () => {
    try {
      setLoading(true);

      // First, try to find existing chat
      const existingChat = await fetcher({
        path: "/api/chat/find-by-context",
        shouldShowLoader: false,
      }, {
        json: {
          consultationType,
          appointmentId,
          admissionId,
        },
      });

      if (existingChat?.success && existingChat.chat) {
        setChat(existingChat.chat);
        setParticipants(existingChat.participants || []);
        await loadMessages(existingChat.chat.id);
      } else {
        // Create new chat
        const newChat = await fetcher({
          path: "/api/chat/create",
        }, {
          json: {
            consultationType,
            appointmentId,
            admissionId,
            participants: [
              { userId: doctorId, role: "DOCTOR", visibleFromMessageId: null },
              { userId: patientId, role: "PATIENT", visibleFromMessageId: null },
            ],
          },
        });

        if (newChat?.success) {
          setChat(newChat.chat);
          setParticipants([]);
          setMessages([]);
        }
      }
    } catch (error) {
      console.error("Failed to initialize chat:", error);
      toast.error("Failed to load chat");
    } finally {
      setLoading(false);
    }
  };

  // Load messages
  const loadMessages = async (chatId: number, page = 0) => {
    try {
      const response = await fetcher({
        path: "/api/chat/messages/get",
        shouldShowLoader: false,
      }, {
        json: {
          chatId,
          page,
          size: 50,
        },
      });

      if (response?.success) {
        setMessages(response.messages.reverse()); // Reverse to show oldest first
        
        // Mark messages as seen
        await markAsSeen(chatId);
      }
    } catch (error) {
      console.error("Failed to load messages:", error);
    }
  };

  // Send text message
  const sendMessage = async () => {
    if (!messageText.trim() || !chat) return;

    try {
      setSending(true);

      const response = await fetcher({
        path: "/api/chat/message/send",
      }, {
        json: {
          chatId: chat.id,
          messageType: "TEXT",
          messageText: messageText.trim(),
          fileUrl: null,
          fileName: null,
          mimeType: null,
          parentMessageId: replyTo?.id || null,
          payload: null,
        },
      });

      if (response?.success) {
        setMessages((prev) => [...prev, response.message]);
        setMessageText("");
        setReplyTo(null);
      }
    } catch (error) {
      console.error("Failed to send message:", error);
      toast.error("Failed to send message");
    } finally {
      setSending(false);
    }
  };

  // Send file message
  const sendFile = async (file: File) => {
    if (!chat) return;

    try {
      setSending(true);

      // Upload file first (implement your file upload logic)
      const fileUrl = await uploadFile(file);

      const response = await fetcher({
        path: "/api/chat/message/send",
      }, {
        json: {
          chatId: chat.id,
          messageType: "FILE",
          messageText: `Sent ${file.name}`,
          fileUrl: fileUrl,
          fileName: file.name,
          mimeType: file.type,
          parentMessageId: null,
          payload: JSON.stringify({
            fileSize: file.size,
            uploadedAt: new Date().toISOString(),
          }),
        },
      });

      if (response?.success) {
        setMessages((prev) => [...prev, response.message]);
        toast.success("File sent successfully");
      }
    } catch (error) {
      console.error("Failed to send file:", error);
      toast.error("Failed to send file");
    } finally {
      setSending(false);
    }
  };

  // Upload file helper (implement based on your file storage)
  const uploadFile = async (file: File): Promise<string> => {
    // TODO: Implement actual file upload to S3/storage
    // For now, return dummy URL
    return `https://storage.example.com/${file.name}`;
  };

  // Send action message (button)
  const sendAction = async (action: string, formType: string) => {
    if (!chat) return;

    try {
      const response = await fetcher({
        path: "/api/chat/message/send",
      }, {
        json: {
          chatId: chat.id,
          messageType: "ACTION",
          messageText: `Please fill ${formType} form`,
          fileUrl: null,
          fileName: null,
          mimeType: null,
          parentMessageId: null,
          payload: JSON.stringify({
            action,
            form: formType,
            context: { appointmentId, admissionId },
          }),
        },
      });

      if (response?.success) {
        setMessages((prev) => [...prev, response.message]);
      }
    } catch (error) {
      console.error("Failed to send action:", error);
    }
  };

  // Send API result message
  const sendAPIResult = async (apiName: string, data: any) => {
    if (!chat) return;

    try {
      const response = await fetcher({
        path: "/api/chat/message/send",
      }, {
        json: {
          chatId: chat.id,
          messageType: "API_RESULT",
          messageText: `Results from ${apiName}`,
          fileUrl: null,
          fileName: null,
          mimeType: null,
          parentMessageId: null,
          payload: JSON.stringify({
            api: { name: apiName, timestamp: new Date().toISOString() },
            response: data,
          }),
        },
      });

      if (response?.success) {
        setMessages((prev) => [...prev, response.message]);
      }
    } catch (error) {
      console.error("Failed to send API result:", error);
    }
  };

  // Mark messages as seen
  const markAsSeen = async (chatId: number) => {
    try {
      await fetcher({
        path: "/api/chat/messages/mark-seen",
        shouldShowLoader: false,
      }, {
        json: { chatId },
      });
    } catch (error) {
      console.error("Failed to mark as seen:", error);
    }
  };

  // Add participant (referral doctor)
  const addParticipant = async (userId: number, role: string, showFullHistory: boolean) => {
    if (!chat) return;

    try {
      const response = await fetcher({
        path: "/api/chat/participant/add",
      }, {
        json: {
          chatId: chat.id,
          userId,
          role,
          visibleFromMessageId: showFullHistory ? null : messages[messages.length - 1]?.id,
        },
      });

      if (response?.success) {
        setParticipants((prev) => [...prev, response.participant]);
        toast.success("Participant added successfully");
      }
    } catch (error) {
      console.error("Failed to add participant:", error);
      toast.error("Failed to add participant");
    }
  };

  // Close chat
  const closeChat = async () => {
    if (!chat) return;

    try {
      const response = await fetcher({
        path: "/api/chat/status/update",
      }, {
        json: {
          chatId: chat.id,
          status: "CLOSED",
        },
      });

      if (response?.success) {
        setChat(response.chat);
        toast.success("Chat closed");
      }
    } catch (error) {
      console.error("Failed to close chat:", error);
      toast.error("Failed to close chat");
    }
  };

  // Render message based on type
  const renderMessage = (message: Message) => {
    const isOwn = message.senderId === user?.id;

    switch (message.messageType) {
      case "TEXT":
        return (
          <div className={`flex ${isOwn ? "justify-end" : "justify-start"} mb-4`}>
            <div
              className={`max-w-[70%] px-4 py-2 rounded-lg ${
                isOwn ? "bg-blue-500 text-white" : "bg-gray-200 text-gray-800"
              }`}
            >
              {message.parentMessageId && (
                <div className="text-xs opacity-75 mb-1 border-l-2 pl-2">
                  Replying to message
                </div>
              )}
              <p className="text-sm">{message.messageText}</p>
              <span className="text-xs opacity-75">
                {new Date(message.createdAt).toLocaleTimeString()}
              </span>
            </div>
          </div>
        );

      case "FILE":
        return (
          <div className={`flex ${isOwn ? "justify-end" : "justify-start"} mb-4`}>
            <div
              className={`max-w-[70%] px-4 py-2 rounded-lg ${
                isOwn ? "bg-blue-500 text-white" : "bg-gray-200 text-gray-800"
              }`}
            >
              <div className="flex items-center gap-2">
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"
                  />
                </svg>
                <div>
                  <a
                    href={message.fileUrl || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    {message.fileName}
                  </a>
                  <p className="text-xs opacity-75">{message.messageText}</p>
                </div>
              </div>
              <span className="text-xs opacity-75 block mt-1">
                {new Date(message.createdAt).toLocaleTimeString()}
              </span>
            </div>
          </div>
        );

      case "ACTION":
        const actionPayload = message.payload ? JSON.parse(message.payload) : null;
        return (
          <div className={`flex ${isOwn ? "justify-end" : "justify-start"} mb-4`}>
            <div className="max-w-[70%] px-4 py-3 rounded-lg bg-yellow-50 border border-yellow-200">
              <p className="text-sm text-gray-800 mb-2">{message.messageText}</p>
              {actionPayload && (
                <button
                  className="px-4 py-2 bg-blue-500 text-white rounded-md text-sm hover:bg-blue-600"
                  onClick={() => {
                    // Handle action - navigate to form, etc.
                    console.log("Action clicked:", actionPayload);
                  }}
                >
                  {actionPayload.form || "Open"}
                </button>
              )}
              <span className="text-xs text-gray-500 block mt-2">
                {new Date(message.createdAt).toLocaleTimeString()}
              </span>
            </div>
          </div>
        );

      case "API_RESULT":
        const apiPayload = message.payload ? JSON.parse(message.payload) : null;
        return (
          <div className={`flex ${isOwn ? "justify-end" : "justify-start"} mb-4`}>
            <div className="max-w-[70%] px-4 py-3 rounded-lg bg-green-50 border border-green-200">
              <p className="text-sm font-medium text-gray-800 mb-2">{message.messageText}</p>
              {apiPayload?.response && (
                <div className="text-xs text-gray-700 bg-white p-2 rounded">
                  <pre className="whitespace-pre-wrap">
                    {JSON.stringify(apiPayload.response, null, 2)}
                  </pre>
                </div>
              )}
              <span className="text-xs text-gray-500 block mt-2">
                {new Date(message.createdAt).toLocaleTimeString()}
              </span>
            </div>
          </div>
        );

      case "SYSTEM":
        return (
          <div className="flex justify-center mb-4">
            <div className="px-4 py-2 bg-gray-100 rounded-full text-xs text-gray-600">
              {message.messageText}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[600px] bg-white rounded-lg shadow-lg">
      {/* Header */}
      <div className="px-4 py-3 bg-blue-500 text-white rounded-t-lg flex items-center justify-between">
        <div>
          <h3 className="font-semibold">
            {consultationType} Consultation Chat
          </h3>
          <p className="text-xs opacity-90">
            {participants.length} participant{participants.length !== 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex gap-2">
          {chat?.status === "ACTIVE" && (
            <button
              onClick={closeChat}
              className="px-3 py-1 bg-red-500 hover:bg-red-600 rounded text-sm"
            >
              Close Chat
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500">
            No messages yet. Start the conversation!
          </div>
        ) : (
          messages.map((message) => (
            <div key={message.id}>{renderMessage(message)}</div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Actions */}
      {user?.id === doctorId && (
        <div className="px-4 py-2 bg-gray-100 border-t flex gap-2 overflow-x-auto">
          <button
            onClick={() => sendAction("OPEN_FORM", "HNP")}
            className="px-3 py-1 bg-purple-500 text-white rounded text-sm hover:bg-purple-600 whitespace-nowrap"
          >
            Send H&P Form
          </button>
          <button
            onClick={() =>
              sendAPIResult("GET_MEDICATIONS", {
                medications: [
                  { name: "Amoxicillin", dose: "500mg", frequency: "TID" },
                ],
              })
            }
            className="px-3 py-1 bg-green-500 text-white rounded text-sm hover:bg-green-600 whitespace-nowrap"
          >
            Send Medications
          </button>
        </div>
      )}

      {/* Reply indicator */}
      {replyTo && (
        <div className="px-4 py-2 bg-blue-50 border-t flex items-center justify-between">
          <div className="text-sm text-gray-700">
            <span className="font-medium">Replying to:</span> {replyTo.messageText}
          </div>
          <button
            onClick={() => setReplyTo(null)}
            className="text-red-500 hover:text-red-700"
          >
            ✕
          </button>
        </div>
      )}

      {/* Input */}
      {chat?.status === "ACTIVE" ? (
        <div className="px-4 py-3 bg-white border-t rounded-b-lg">
          <div className="flex gap-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) sendFile(file);
              }}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg"
              disabled={sending}
            >
              📎
            </button>
            <input
              type="text"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Type a message..."
              className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={sending}
            />
            <button
              onClick={sendMessage}
              disabled={!messageText.trim() || sending}
              className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed"
            >
              {sending ? "..." : "Send"}
            </button>
          </div>
        </div>
      ) : (
        <div className="px-4 py-3 bg-gray-100 text-center text-gray-600 rounded-b-lg">
          This chat is {chat?.status.toLowerCase()}
        </div>
      )}
    </div>
  );
}