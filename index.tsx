
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import { 
  Send, 
  User, 
  MessageSquare, 
  LogOut, 
  Loader2, 
  Mail, 
  Lock, 
  Camera, 
  AlertCircle, 
  Eye, 
  EyeOff, 
  Check, 
  Info, 
  Maximize2, 
  Minimize2, 
  Trash2, 
  Reply, 
  X,
  RefreshCw,
  LogOut as LogOutIcon
} from 'lucide-react';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://qzbyafqkxgjlnuprjvjt.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF6YnlhZnFreGdqbG51cHJqdmp0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg3OTQyMTYsImV4cCI6MjA4NDM3MDIxNn0.CHFmvq_33a9Jf00pDNYJPqv6_aALcY_Wa2q1PiP1Hhw';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

type Profile = {
  id?: string;
  username: string;
  avatar_url: string;
  role?: 'user' | 'admin';
};

type ReplyMetadata = {
  id: string | number;
  user: string;
  text: string;
};

type Message = {
  id: number | string;
  content: string; 
  user_id: string;
  created_at: string;
  profiles?: Profile;
};

type Toast = {
  id: string;
  message: string;
  type: 'success' | 'info' | 'error';
};

const DEFAULT_AVATAR_STYLES = [
  'adventurer', 'avataaars', 'big-ears', 'bottts', 'croodles', 
  'fun-emoji', 'lorelei', 'micah', 'notionists', 'pixel-art'
];

const THEME = {
  bg: '#0a1210',
  surface: '#121d1a',
  primary: '#10b981', 
  textMain: '#f8fafc',
  textDim: '#64748b',
};

const getEmailPrefix = (email: string) => email ? email.split('@')[0] : 'User';
const getStableAvatar = (seed: string) => `https://ui-avatars.com/api/?name=${encodeURIComponent(seed)}&background=10b981&color=fff&bold=true`;

const App = () => {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'profile'>('chat');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [showHeader, setShowHeader] = useState(true);

  const addToast = useCallback((message: string, type: 'success' | 'info' | 'error' = 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  const fetchProfile = useCallback(async (userId: string, currentUserEmail?: string) => {
    const { data } = await supabase
      .from('profiles')
      .select('username, avatar_url, role')
      .eq('id', userId)
      .single();
    
    const fallbackUsername = currentUserEmail ? getEmailPrefix(currentUserEmail) : 'User';
    
    if (data) {
      setProfile({
        username: data.username || fallbackUsername,
        avatar_url: data.avatar_url || getStableAvatar(data.username || fallbackUsername),
        role: data.role || 'user'
      });
    } else {
      setProfile({
        username: fallbackUsername,
        avatar_url: getStableAvatar(fallbackUsername),
        role: 'user'
      });
    }
    return data;
  }, []);

  const cleanupOldMessages = async () => {
    try {
      const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      await supabase.from('messages').delete().lt('created_at', tenMinutesAgo);
    } catch (e) { console.error('Cleanup error:', e); }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      const loggedUser = session?.user ?? null;
      setUser(loggedUser);
      if (loggedUser) { fetchProfile(loggedUser.id, loggedUser.email); cleanupOldMessages(); }
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const loggedUser = session?.user ?? null;
      setUser(loggedUser);
      if (loggedUser) { fetchProfile(loggedUser.id, loggedUser.email); cleanupOldMessages(); }
    });

    return () => subscription.unsubscribe();
  }, [fetchProfile]);

  useEffect(() => {
    if (user) {
      const interval = setInterval(cleanupOldMessages, 60000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const goToProfile = async () => {
    setIsSyncing(true);
    setShowHeader(false); 
    
    if (user) await fetchProfile(user.id, user.email);
    await new Promise(resolve => setTimeout(resolve, 300));
    
    setActiveTab('profile');
    setIsSyncing(false);
  };

  const backToChat = () => {
    setActiveTab('chat');
    setShowHeader(true);
  };

  if (loading) {
    return (
      <div className="h-[100dvh] w-full flex items-center justify-center" style={{ backgroundColor: THEME.bg }}>
        <Loader2 className="w-10 h-10 animate-spin" style={{ color: THEME.primary }} />
      </div>
    );
  }

  return (
    <div className="h-[100dvh] w-full text-slate-50 font-sans overflow-hidden flex flex-col relative selection:bg-emerald-500/30" style={{ backgroundColor: THEME.bg }}>
      {isSyncing && (
        <div className="fixed inset-0 z-[9999] bg-slate-950/90 backdrop-blur-xl flex flex-col items-center justify-center animate-in fade-in duration-200">
           <div className="relative">
              <RefreshCw className="w-12 h-12 text-emerald-500 animate-spin" />
              <div className="absolute inset-0 blur-xl bg-emerald-500/20 animate-pulse"></div>
           </div>
           <p className="mt-6 text-[11px] font-black text-emerald-500 uppercase tracking-[0.5em] animate-pulse">Syncing Account</p>
        </div>
      )}

      <div className="fixed top-safe left-1/2 -translate-x-1/2 z-[9999] flex flex-col gap-2 pointer-events-none w-full max-w-[320px] pt-4 px-4">
        {toasts.map((toast) => (
          <div key={toast.id} className={`pointer-events-auto px-4 py-3 rounded-2xl shadow-2xl border backdrop-blur-xl animate-in fade-in duration-300 flex items-center gap-3 ${
            toast.type === 'success' ? 'bg-emerald-600/20 border-emerald-500/30 text-emerald-400' :
            toast.type === 'error' ? 'bg-red-600/20 border-red-500/30 text-red-400' : 'bg-white/5 border-white/10 text-white'
          }`}>
            <div className={`p-1.5 rounded-xl ${toast.type === 'success' ? 'bg-emerald-500/20' : toast.type === 'error' ? 'bg-red-500/20' : 'bg-white/10'}`}>
              {toast.type === 'success' ? <Check size={14} strokeWidth={3} /> : toast.type === 'error' ? <AlertCircle size={14} /> : <Info size={14} />}
            </div>
            <span className="text-xs font-semibold">{toast.message}</span>
          </div>
        ))}
      </div>

      {!user ? (
        <AuthScreen addToast={addToast} />
      ) : (
        <>
          <header className={`px-5 py-3 border-b border-white/5 bg-opacity-80 backdrop-blur-xl flex justify-between items-center z-10 min-h-[60px] shrink-0 transition-opacity duration-300 ${showHeader ? 'opacity-100' : 'opacity-0 pointer-events-none absolute'}`}>
            <div className="flex-1"></div>
            <div className="flex items-center gap-2">
              <div className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </div>
              <span className="text-[11px] font-black tracking-[0.3em] text-slate-300 uppercase">Live Chat</span>
            </div>
            <div className="flex-1 flex justify-end items-center gap-1.5">
              <button onClick={goToProfile} className="p-2 rounded-xl transition-all active:scale-95 text-slate-400 hover:text-emerald-400">
                <User size={18} />
              </button>
              <button onClick={() => setShowHeader(false)} className="p-2 text-slate-400 hover:text-emerald-400 transition-all active:scale-95">
                <Maximize2 size={18} />
              </button>
            </div>
          </header>

          {!showHeader && activeTab === 'chat' && !isSyncing && (
            <button onClick={() => setShowHeader(true)} className="fixed top-4 right-4 z-[50] p-3 bg-slate-900/50 border border-white/10 backdrop-blur-md rounded-2xl text-emerald-500 animate-in fade-in shadow-2xl active:scale-90">
              <Minimize2 size={20} />
            </button>
          )}

          <main className="flex-1 min-h-0 overflow-hidden relative flex flex-col">
            {activeTab === 'chat' ? (
              <ChatRoom user={user} addToast={addToast} profile={profile} />
            ) : (
              <ProfileScreen user={user} profile={profile} refreshProfile={() => fetchProfile(user.id, user.email)} addToast={addToast} backToChat={backToChat} />
            )}
          </main>
        </>
      )}
    </div>
  );
};

const AuthScreen = ({ addToast }: { addToast: any }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error, data } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (data.user) {
          const defaultUsername = email.split('@')[0];
          await supabase.from('profiles').upsert({
            id: data.user.id,
            username: defaultUsername,
            avatar_url: getStableAvatar(defaultUsername),
            role: 'user'
          });
        }
        addToast("Done! Check your email", "success");
      }
    } catch (err: any) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 overflow-y-auto" style={{ backgroundColor: THEME.bg }}>
      <div className="w-full max-w-[340px] space-y-12 animate-in fade-in zoom-in-95 duration-500 text-center">
        <div>
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-[2rem] bg-emerald-500/10 text-emerald-500 mb-8 border border-emerald-500/20 shadow-2xl">
            <MessageSquare size={40} />
          </div>
          <h2 className="text-4xl font-black text-slate-50 tracking-tighter uppercase italic">LiveChat</h2>
          <div className="h-1 w-12 bg-emerald-500 mx-auto mt-4 rounded-full shadow-[0_0_15px_rgba(16,185,129,0.5)]"></div>
        </div>
        
        <form onSubmit={handleAuth} className="space-y-4 flex flex-col items-center">
          <div className="space-y-1.5 w-full text-left">
            <label className="text-[10px] font-black text-emerald-500/50 uppercase tracking-[0.3em] ml-1">Account ID</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-slate-800/20 border border-white/5 rounded-2xl py-4 px-6 text-sm text-white focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all placeholder:text-slate-700" placeholder="your@email.com" />
          </div>
          <div className="space-y-1.5 w-full text-left">
            <label className="text-[10px] font-black text-emerald-500/50 uppercase tracking-[0.3em] ml-1">Secure Key</label>
            <div className="relative">
              <input type={showPassword ? "text" : "password"} required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-slate-800/20 border border-white/5 rounded-2xl py-4 px-6 text-sm text-white focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all placeholder:text-slate-700" placeholder="••••••••" />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-emerald-400">
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <button disabled={loading} className="w-fit min-w-[180px] px-8 py-4 bg-emerald-600 hover:bg-emerald-500 text-slate-900 font-black rounded-2xl transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 text-xs shadow-xl shadow-emerald-900/10 mt-6 uppercase tracking-widest">
            {loading ? <Loader2 className="animate-spin" size={18} /> : (isLogin ? 'CONNECT' : 'REGISTER')}
          </button>
        </form>

        <div className="text-center pt-4">
          <button onClick={() => setIsLogin(!isLogin)} className="text-[11px] font-black text-slate-500 hover:text-emerald-500 transition-colors uppercase tracking-[0.2em]">
            {isLogin ? "No account? Join us" : "Back to login"}
          </button>
        </div>
      </div>
    </div>
  );
};

const ChatRoom = ({ user, addToast, profile }: { user: any, addToast: any, profile: Profile | null }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [replyingTo, setReplyingTo] = useState<ReplyMetadata | null>(null);
  const [deletingMessageId, setDeletingMessageId] = useState<string | number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  const fetchMessages = async () => {
    const { data: rawMessages, error: msgError } = await supabase.from('messages').select('*').order('created_at', { ascending: true }).limit(100);
    if (msgError) return;
    const userIds = Array.from(new Set(rawMessages.map(m => m.user_id)));
    const { data: profiles } = await supabase.from('profiles').select('id, username, avatar_url, role').in('id', userIds);
    setMessages(rawMessages.map(msg => ({ ...msg, profiles: profiles?.find(p => p.id === msg.user_id) })));
    setTimeout(() => scrollToBottom('auto'), 100);
  };

  useEffect(() => {
    fetchMessages();
    const channel = supabase.channel('public:messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, async (payload) => {
        const { data: senderProfile } = await supabase.from('profiles').select('username, avatar_url, role').eq('id', payload.new.user_id).single();
        setMessages((prev) => [...prev, { ...payload.new, profiles: senderProfile } as Message]);
        setTimeout(() => scrollToBottom(), 100);
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' }, (payload) => {
        setMessages((prev) => prev.filter(m => m.id !== payload.old.id));
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || isSending) return;
    setIsSending(true);
    let finalContent = newMessage.trim();
    if (replyingTo) finalContent = JSON.stringify({ text: newMessage.trim(), replyTo: replyingTo });
    const { error } = await supabase.from('messages').insert([{ content: finalContent, user_id: user.id }]);
    if (error) addToast("Failed to send!", "error");
    else { setNewMessage(''); setReplyingTo(null); scrollToBottom(); }
    setIsSending(false);
  };

  const deleteMessage = async (id: string | number) => {
    const { error } = await supabase.from('messages').delete().eq('id', id).eq('user_id', user.id);
    if (error) addToast("Delete failed", "error");
    setDeletingMessageId(null);
  };

  const renderMessageContent = (content: string, isMe: boolean) => {
    try {
      const parsed = JSON.parse(content);
      if (parsed.replyTo) {
        return (
          <div className="space-y-1.5">
            <div className={`border-l-2 px-3 py-1.5 rounded-lg text-[10px] mb-1 opacity-80 italic ${isMe ? 'bg-black/10 border-black/30' : 'bg-slate-900/40 border-emerald-500'}`}>
              <span className={`font-black block mb-0.5 ${isMe ? 'text-black' : 'text-emerald-400'}`}>{parsed.replyTo.user}</span>
              <span className={`line-clamp-1 ${isMe ? 'text-black/60' : 'text-slate-400'}`}>{parsed.replyTo.text}</span>
            </div>
            <p className={`text-[14px] leading-relaxed font-semibold ${isMe ? 'text-slate-900' : 'text-slate-50'}`}>{parsed.text}</p>
          </div>
        );
      }
    } catch (e) {}
    return <p className={`text-[14px] leading-relaxed font-semibold ${isMe ? 'text-slate-900' : 'text-slate-50'}`}>{content}</p>;
  };

  return (
    <div className="flex flex-col h-full relative" style={{ backgroundColor: THEME.bg }}>
      {deletingMessageId !== null && (
        <div className="absolute inset-0 z-[100] flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-[280px] bg-slate-900 border border-white/10 rounded-[2rem] p-8 text-center space-y-6 shadow-2xl">
            <div className="w-14 h-14 bg-red-500/10 text-red-500 rounded-2xl flex items-center justify-center mx-auto"><Trash2 size={24} /></div>
            <p className="text-lg font-black text-white">Delete Chat?</p>
            <div className="flex flex-col gap-2">
              <button onClick={() => deleteMessage(deletingMessageId)} className="w-full py-4 bg-red-600 text-white font-black rounded-2xl text-xs active:scale-95 transition-all">DELETE</button>
              <button onClick={() => setDeletingMessageId(null)} className="w-full py-3 text-slate-500 font-bold text-[10px] uppercase tracking-widest">Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-5 scrollbar-hide pt-4">
        {messages.map((msg) => {
          const isMe = msg.user_id === user.id;
          const displayUser = msg.profiles?.username || 'User';
          const displayAvatar = msg.profiles?.avatar_url || getStableAvatar(displayUser);
          const isAdmin = msg.profiles?.role === 'admin';
          
          return (
            <div key={msg.id} className={`flex items-end gap-2.5 animate-in fade-in duration-300 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className="shrink-0 w-8 h-8 mb-1">
                <img src={displayAvatar} alt={displayUser} onError={(e) => { (e.target as HTMLImageElement).src = getStableAvatar(displayUser); }} className={`w-full h-full rounded-xl border bg-slate-900 object-cover ${isMe ? 'border-emerald-500/30' : 'border-white/5'}`} />
              </div>

              <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-[82%] group`}>
                <div className={`flex items-center gap-2 mb-1 px-1 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                   <div className="flex items-center gap-1">
                      <span className={`text-[8px] font-black uppercase tracking-widest ${isMe ? 'text-emerald-500' : 'text-slate-600'}`}>{isMe ? 'You' : displayUser}</span>
                      {isAdmin && (
                        <div className="flex items-center gap-0.5 bg-red-600/20 text-red-500 px-1.5 py-0.5 rounded-full border border-red-500/30">
                          <span className="text-[6px] font-black uppercase tracking-widest">Admin</span>
                        </div>
                      )}
                   </div>
                   <span className="text-[7px] font-bold text-slate-400 tabular-nums uppercase">{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                
                <div className={`relative flex items-center gap-2 group ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                   <div className={`px-4 py-3 rounded-2xl shadow-lg break-words w-full transition-all border ${
                     isMe ? 'bg-emerald-500 border-emerald-400 rounded-br-none' : 'bg-slate-800/40 border-white/5 text-slate-50 rounded-bl-none'
                   }`}>
                     {renderMessageContent(msg.content, isMe)}
                   </div>
                   
                   <div className={`flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                      <button onClick={() => {
                        let text = msg.content;
                        try { const p = JSON.parse(msg.content); text = p.text; } catch(e){}
                        setReplyingTo({ id: msg.id, user: displayUser, text: text.substring(0, 30) + '...' });
                      }} className="p-2 text-slate-600 hover:text-emerald-400 active:scale-90"><Reply size={14} /></button>
                      {(isMe || profile?.role === 'admin') && <button onClick={() => setDeletingMessageId(msg.id)} className="p-2 text-slate-600 hover:text-red-500 active:scale-90"><Trash2 size={14} /></button>}
                   </div>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} className="h-4" />
      </div>

      <div className="p-4 bg-opacity-95 backdrop-blur-3xl border-t border-white/5 pb-safe shrink-0" style={{ backgroundColor: THEME.bg }}>
        <form onSubmit={sendMessage} className="max-w-[500px] mx-auto space-y-3">
          {replyingTo && (
            <div className="bg-emerald-500/5 border-l-4 border-emerald-500 px-4 py-2.5 rounded-xl flex justify-between items-center animate-in fade-in">
              <div className="overflow-hidden pr-4">
                <span className="text-[9px] font-black text-emerald-500 uppercase block mb-0.5">Reply to {replyingTo.user}</span>
                <p className="text-[11px] text-slate-500 truncate">"{replyingTo.text}"</p>
              </div>
              <button type="button" onClick={() => setReplyingTo(null)} className="p-1 text-slate-600 hover:text-red-500"><X size={18} /></button>
            </div>
          )}
          <div className="flex items-center gap-2.5">
            <div className="flex-1 relative">
              <input type="text" value={newMessage} onChange={(e) => setNewMessage(e.target.value)} placeholder="Message..." className="w-full bg-slate-800/20 border border-white/5 rounded-2xl py-3 px-5 text-[15px] text-slate-50 focus:ring-1 focus:ring-emerald-500/40 outline-none placeholder:text-slate-700 transition-all shadow-inner" />
            </div>
            <button type="submit" disabled={!newMessage.trim() || isSending} className="w-11 h-11 rounded-xl flex items-center justify-center transition-all active:scale-90 bg-emerald-600 hover:bg-emerald-500 text-slate-900 shadow-lg shadow-emerald-900/20 disabled:opacity-20 shrink-0">
              {isSending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const ProfileScreen = ({ user, profile, refreshProfile, addToast, backToChat }: { user: any, profile: Profile | null, refreshProfile: any, addToast: any, backToChat: any }) => {
  const [username, setUsername] = useState(profile?.username || getEmailPrefix(user.email));
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || getStableAvatar(getEmailPrefix(user.email)));
  const [saving, setSaving] = useState(false);
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);

  useEffect(() => {
    if (profile) {
      setUsername(profile.username);
      setAvatarUrl(profile.avatar_url);
    }
  }, [profile]);

  const updateProfile = async () => {
    if (!username.trim()) return addToast("Username needed", "error");
    setSaving(true);
    const { error } = await supabase.from('profiles').upsert({ id: user.id, username: username.trim(), avatar_url: avatarUrl, updated_at: new Date().toISOString() });
    setSaving(false);
    if (error) addToast("Update failed", "error");
    else { addToast("Profile saved!", "success"); refreshProfile(); }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 scrollbar-hide relative" style={{ backgroundColor: THEME.bg }}>
      {showSignOutConfirm && (
        <div className="fixed inset-0 z-[1000] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in duration-200">
           <div className="w-full max-w-[280px] bg-slate-900 border border-white/10 rounded-[2rem] p-8 text-center space-y-6 shadow-2xl">
              <div className="w-14 h-14 bg-red-500/10 text-red-500 rounded-2xl flex items-center justify-center mx-auto"><LogOutIcon size={24} /></div>
              <p className="text-lg font-black text-white">Sign Out?</p>
              <p className="text-xs text-slate-500 font-medium leading-relaxed">Are you sure you want to end your session?</p>
              <div className="flex flex-col gap-2">
                <button onClick={() => supabase.auth.signOut()} className="w-full py-4 bg-red-600 text-white font-black rounded-2xl text-xs active:scale-95 transition-all">SIGN OUT</button>
                <button onClick={() => setShowSignOutConfirm(false)} className="w-full py-3 text-slate-500 font-bold text-[10px] uppercase tracking-widest">Cancel</button>
              </div>
           </div>
        </div>
      )}

      <div className="max-w-[380px] mx-auto space-y-12 pb-24 animate-in fade-in duration-300">
        <div className="flex justify-between items-center">
            <button onClick={backToChat} className="px-4 py-2.5 bg-slate-800/20 text-emerald-500 rounded-xl border border-white/5 text-[10px] font-black tracking-widest flex items-center gap-2 active:scale-95 transition-all"><X size={16} /> BACK</button>
            <span className="text-[10px] font-black text-slate-700 uppercase tracking-[0.4em]">SETTINGS</span>
        </div>

        <div className="flex flex-col items-center">
          <div className="relative group">
            <div className="w-28 h-28 rounded-[2rem] overflow-hidden border-2 border-emerald-500/20 shadow-2xl bg-slate-900 flex items-center justify-center p-2 transition-all">
              <img src={avatarUrl} alt="Avatar" onError={(e) => { (e.target as HTMLImageElement).src = getStableAvatar(username); }} className="w-full h-full object-cover rounded-[1.7rem]" />
            </div>
            <div className="absolute -bottom-1 -right-1 bg-emerald-500 p-3 rounded-2xl text-slate-900 shadow-2xl ring-4 ring-[#0a1210]"><Camera size={16} /></div>
          </div>
          
          <div className="mt-6 flex flex-col items-center gap-2">
             <div className="flex items-center gap-2">
                <h2 className="text-2xl font-black text-slate-50 italic tracking-tight">{username || getEmailPrefix(user.email)}</h2>
                {profile?.role === 'admin' && (
                  <div className="flex items-center gap-1 bg-red-600 text-white px-2.5 py-1 rounded-lg shadow-[0_0_15px_rgba(220,38,38,0.5)]">
                    <span className="text-[9px] font-black uppercase tracking-tighter">Admin</span>
                  </div>
                )}
             </div>
             <p className="text-slate-700 text-[9px] font-black uppercase tracking-[0.3em]">{user.email}</p>
          </div>
        </div>

        <div className="space-y-10 flex flex-col items-center">
          <div className="space-y-4 w-full text-left">
            <h3 className="text-[10px] font-black text-emerald-500/30 uppercase tracking-[0.3em] px-1">Style Preset</h3>
            <div className="grid grid-cols-5 gap-3 bg-slate-800/10 p-4 rounded-[1.8rem] border border-white/5">
              {DEFAULT_AVATAR_STYLES.map((style) => (
                <button key={style} onClick={() => {
                  const seed = Math.random().toString(36).substring(7);
                  setAvatarUrl(`https://api.dicebear.com/7.x/${style}/svg?seed=${seed}`);
                }} className={`aspect-square rounded-xl overflow-hidden border-2 transition-all active:scale-90 ${avatarUrl.includes(`/${style}/`) ? 'border-emerald-500 bg-emerald-500/10' : 'border-white/5 hover:border-white/10'}`}>
                  <img src={`https://api.dicebear.com/7.x/${style}/svg?seed=preview`} className="w-full h-full object-cover p-1" />
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2 w-full text-left">
            <h3 className="text-[10px] font-black text-emerald-500/30 uppercase tracking-[0.3em] px-1">User Name</h3>
            <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder={getEmailPrefix(user.email)} className="w-full bg-slate-800/20 border border-white/5 rounded-2xl py-4 px-6 text-[15px] text-white font-bold outline-none focus:ring-1 focus:ring-emerald-500/50 transition-all" />
          </div>
          <div className="pt-4 flex flex-col items-center gap-6 w-full">
            <button onClick={updateProfile} disabled={saving} className="w-fit px-12 py-5 bg-emerald-600 text-slate-900 font-black rounded-2xl text-[13px] uppercase tracking-[0.3em] shadow-xl active:scale-95 transition-all flex items-center justify-center gap-3">{saving ? <Loader2 className="animate-spin" size={20} /> : "SAVE CHANGES"}</button>
            <button onClick={() => setShowSignOutConfirm(true)} className="w-fit px-10 py-4 bg-red-500/10 border border-red-500/20 text-red-400 font-bold rounded-2xl text-[10px] uppercase tracking-[0.2em] flex items-center justify-center gap-2 hover:bg-red-500/20 transition-all active:scale-95"><LogOut size={14} /> Sign Out</button>
          </div>
        </div>
      </div>
    </div>
  );
};

const container = document.getElementById('root');
const root = createRoot(container!);
root.render(<App />);
