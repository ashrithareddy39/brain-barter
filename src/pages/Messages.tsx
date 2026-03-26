import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLocation, useNavigate } from "react-router-dom";
import { getConversations, getMessages, sendMessage, getUserById, Message, User } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ArrowLeft, Send, User as UserIcon, MessageSquare } from "lucide-react";

export default function Messages() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [conversations, setConversations] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!currentUser) {
      navigate("/");
      return;
    }

    const loadConversations = async () => {
      const uids = await getConversations(currentUser.uid);
      
      const queryParams = new URLSearchParams(location.search);
      const urlUserId = queryParams.get("user");
      
      if (urlUserId && !uids.includes(urlUserId)) {
        uids.push(urlUserId);
      }
      
      const usersData = await Promise.all(
        uids.map((uid) => getUserById(uid))
      );
      
      const validUsers = usersData.filter(u => u !== null) as User[];
      setConversations(validUsers);

      if (urlUserId) {
        const userFromUrl = validUsers.find(u => u.uid === urlUserId);
        if (userFromUrl) {
          setSelectedUser(userFromUrl);
        } else {
          // Fallback if not in validUsers for some reason
          const fallbackUser = await getUserById(urlUserId);
          if (fallbackUser) setSelectedUser(fallbackUser);
        }
      } else if (validUsers.length > 0) {
        setSelectedUser(validUsers[0]);
      }
    };

    loadConversations();
  }, [currentUser, location, navigate]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    const loadMessages = async () => {
      if (currentUser && selectedUser) {
        const msgs = await getMessages(currentUser.uid, selectedUser.uid);
        setMessages(msgs);
        setTimeout(() => scrollToBottom(), 100);
      }
    };

    if (selectedUser) {
      loadMessages();
      // Simple polling for mock real-time feel
      interval = setInterval(loadMessages, 2000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [currentUser, selectedUser]);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !currentUser || !selectedUser) return;

    await sendMessage(currentUser.uid, selectedUser.uid, newMessage);
    setNewMessage("");
    
    // Optimistically load immediately
    const msgs = await getMessages(currentUser.uid, selectedUser.uid);
    setMessages(msgs);
    setTimeout(() => scrollToBottom(), 100);
  };

  if (!currentUser) return null;

  return (
    <div className="flex flex-col h-screen bg-brainbarter-light">
      <header className="bg-brainbarter-dark text-white p-4 flex items-center shadow-md">
        <Button variant="ghost" className="text-white hover:text-white/80 hover:bg-white/10 mr-4 p-2" onClick={() => navigate("/dashboard")}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-xl font-bold flex-1 text-center pr-10">Messages</h1>
      </header>

      <div className="flex flex-1 overflow-hidden container mx-auto bg-white shadow-lg rounded-t-xl mt-4 border border-gray-200">
        {/* Sidebar */}
        <div className="w-1/3 min-w-[250px] border-r border-gray-100 flex flex-col bg-gray-50/50">
          <div className="p-4 border-b border-gray-100 font-semibold text-gray-700 bg-white">
            Conversations
          </div>
          <ScrollArea className="flex-1">
            {conversations.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground flex flex-col items-center">
                <UserIcon className="h-12 w-12 mb-3 text-gray-300" />
                <p>No active conversations.</p>
                <p className="text-sm mt-2">Connect with users from the Dashboard via requests!</p>
              </div>
            ) : (
              conversations.map((user) => (
                <div
                  key={user.uid}
                  className={`flex items-center gap-3 p-4 cursor-pointer transition-colors border-b border-gray-50/50 ${
                    selectedUser?.uid === user.uid ? "bg-brainbarter-sage/10 border-l-4 border-l-brainbarter-sage" : "hover:bg-gray-100"
                  }`}
                  onClick={() => setSelectedUser(user)}
                >
                  <Avatar>
                    <AvatarImage src={user.photoURL} />
                    <AvatarFallback className="bg-brainbarter-sage/20 text-brainbarter-sage font-medium">{user.displayName?.substring(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 truncate">
                    <h3 className="font-semibold text-sm truncate">{user.displayName}</h3>
                  </div>
                </div>
              ))
            )}
          </ScrollArea>
        </div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col bg-white">
          {selectedUser ? (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-gray-100 flex items-center gap-3 shadow-sm z-10">
                <Avatar>
                  <AvatarImage src={selectedUser.photoURL} />
                  <AvatarFallback className="bg-brainbarter-sage text-white">{selectedUser.displayName?.substring(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div>
                  <h2 className="font-semibold">{selectedUser.displayName}</h2>
                  <span className="text-xs text-green-500 font-medium">Online</span>
                </div>
              </div>

              {/* Messages Area */}
              <ScrollArea className="flex-1 p-4 bg-slate-50/50">
                <div className="space-y-4">
                  {messages.length === 0 ? (
                    <div className="text-center text-muted-foreground my-8 py-8 bg-white border border-gray-100 rounded-lg mx-4">
                      Say hi to {selectedUser.displayName}! Start bartering your skills.
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMe = msg.senderId === currentUser.uid;
                      return (
                        <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                          <div
                            className={`max-w-[70%] rounded-2xl px-4 py-2 ${
                              isMe ? "bg-brainbarter-sage text-white rounded-br-none shadow-sm" : "bg-white border border-gray-200 text-gray-800 rounded-bl-none shadow-sm"
                            }`}
                          >
                            <p>{msg.text}</p>
                            <span className={`text-[10px] block mt-1 ${isMe ? "text-white/70" : "text-gray-400"}`}>
                              {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={scrollRef} />
                </div>
              </ScrollArea>

              {/* Input Area */}
              <div className="p-4 bg-white border-t border-gray-100">
                <form onSubmit={handleSend} className="flex gap-2">
                  <Input
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type your message..."
                    className="flex-1 bg-gray-50 border-gray-200 focus:bg-white transition-colors"
                  />
                  <Button type="submit" disabled={!newMessage.trim()} className="bg-brainbarter-sage hover:bg-brainbarter-mint text-white shadow-sm">
                    <Send className="h-4 w-4 mr-2" />
                    Send
                  </Button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground bg-slate-50/30">
              <MessageSquare className="h-16 w-16 mb-4 text-gray-200" />
              <p className="text-lg font-medium text-gray-500">Select a conversation to start messaging</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
