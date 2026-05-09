import { auth, db, storage } from './firebase-config.js';
import { 
    collection, 
    query, 
    where, 
    orderBy, 
    onSnapshot, 
    addDoc, 
    serverTimestamp,
    doc,
    getDoc,
    setDoc,
    limit
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { AuthGuard } from './auth-guard.js';
import { timeAgo } from './utils.js';

/**
 * Chat Page Controller
 */
export const Chat = {
    user: null,
    currentChatId: null,
    unsubscribeChats: null,
    unsubscribeMessages: null,
    conversations: [],

    async init() {
        await AuthGuard.init();
        if (!AuthGuard.requireLogin()) return;

        this.user = auth.currentUser;
        this.setupEventListeners();
        this.listenForConversations();
        
        // Check for new chat trigger from URL
        this.handleUrlTriggers();
    },

    setupEventListeners() {
        const sendBtn = document.getElementById('send-btn');
        const input = document.getElementById('chat-input');
        const backBtn = document.getElementById('back-to-list');

        if (sendBtn) {
            sendBtn.addEventListener('click', () => this.sendMessage());
        }

        if (input) {
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.sendMessage();
            });
        }

        if (backBtn) {
            backBtn.addEventListener('click', () => {
                document.getElementById('chat-sidebar').classList.remove('hidden');
                document.getElementById('chat-main').classList.add('hidden');
            });
        }
    },

    listenForConversations() {
        const chatsRef = collection(db, 'chats');
        const q = query(
            chatsRef, 
            where('participants', 'array-contains', this.user.uid),
            orderBy('lastMessageTime', 'desc')
        );

        this.unsubscribeChats = onSnapshot(q, (snapshot) => {
            this.conversations = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            this.renderConversationList();
        }, (error) => {
            console.error("Conversations listener error:", error);
            // Show demo if no real data
            if (this.conversations.length === 0) {
                this.renderConversationList(this.getDemoConversations());
            }
        });
    },

    renderConversationList(demoData = null) {
        const list = document.getElementById('conversation-list');
        const data = demoData || this.conversations;

        if (data.length === 0) {
            list.innerHTML = '<p style="text-align: center; color: var(--text-secondary); margin-top: 20px;">No messages yet.</p>';
            return;
        }

        list.innerHTML = '';
        data.forEach(conv => {
            // Find the other participant's data (mocked if not available)
            const otherParticipantId = conv.participants.find(p => p !== this.user.uid);
            
            const div = document.createElement('div');
            div.className = `conversation-item ${this.currentChatId === conv.id ? 'active' : ''}`;
            div.innerHTML = `
                <img src="https://via.placeholder.com/50" class="avatar" style="width: 50px; height: 50px;">
                <div class="conv-info">
                    <div class="conv-name">
                        <span>User_${otherParticipantId.substring(0, 5)}</span>
                        <span class="conv-time">${timeAgo(conv.lastMessageTime)}</span>
                    </div>
                    <div class="conv-last-msg">${conv.lastMessage || 'No messages yet'}</div>
                </div>
            `;

            div.addEventListener('click', () => this.selectConversation(conv));
            list.appendChild(div);
        });
    },

    async selectConversation(conv) {
        this.currentChatId = conv.id;
        
        // UI transitions
        document.getElementById('no-chat-selected').style.display = 'none';
        document.getElementById('active-chat').style.display = 'flex';
        document.getElementById('chat-main').classList.remove('hidden');
        
        if (window.innerWidth <= 768) {
            document.getElementById('chat-sidebar').classList.add('hidden');
        }

        // Header info
        const otherId = conv.participants.find(p => p !== this.user.uid);
        document.getElementById('chat-name').textContent = `User_${otherId.substring(0, 5)}`;
        document.getElementById('chat-avatar').src = 'https://via.placeholder.com/40';

        // Load messages
        this.listenForMessages(conv.id);
        this.renderConversationList(); // Update active class
    },

    listenForMessages(chatId) {
        if (this.unsubscribeMessages) this.unsubscribeMessages();

        const messagesRef = collection(db, 'chats', chatId, 'messages');
        const q = query(messagesRef, orderBy('timestamp', 'asc'), limit(50));

        this.unsubscribeMessages = onSnapshot(q, (snapshot) => {
            const messages = snapshot.docs.map(doc => doc.data());
            this.renderMessages(messages);
        });
    },

    renderMessages(messages) {
        const area = document.getElementById('message-area');
        area.innerHTML = '';

        messages.forEach(msg => {
            const isSent = msg.senderId === this.user.uid;
            const div = document.createElement('div');
            div.className = `message-bubble ${isSent ? 'message-sent' : 'message-received'}`;
            div.innerHTML = `
                <div class="message-text">${msg.text}</div>
                <div class="message-time">${timeAgo(msg.timestamp)}</div>
            `;
            area.appendChild(div);
        });

        // Scroll to bottom
        area.scrollTop = area.scrollHeight;
    },

    async sendMessage() {
        const input = document.getElementById('chat-input');
        const text = input.value.trim();
        if (!text || !this.currentChatId) return;

        input.value = '';

        try {
            const chatRef = doc(db, 'chats', this.currentChatId);
            const messagesRef = collection(db, 'chats', this.currentChatId, 'messages');

            await addDoc(messagesRef, {
                senderId: this.user.uid,
                text: text,
                timestamp: serverTimestamp()
            });

            await setDoc(chatRef, {
                lastMessage: text,
                lastMessageTime: serverTimestamp()
            }, { merge: true });

        } catch (error) {
            console.error("Error sending message:", error);
        }
    },

    async handleUrlTriggers() {
        const params = new URLSearchParams(window.location.search);
        const vendorId = params.get('vendorId');
        
        if (vendorId && vendorId !== this.user.uid) {
            // Find or create chat with vendor
            const chatId = [this.user.uid, vendorId].sort().join('_');
            const chatRef = doc(db, 'chats', chatId);
            const chatSnap = await getDoc(chatRef);

            if (!chatSnap.exists()) {
                await setDoc(chatRef, {
                    participants: [this.user.uid, vendorId],
                    createdAt: serverTimestamp(),
                    lastMessage: 'Conversation started',
                    lastMessageTime: serverTimestamp()
                });
            }
            
            this.selectConversation({ id: chatId, participants: [this.user.uid, vendorId] });
        }
    },

    getDemoConversations() {
        return [
            {
                id: 'demo-chat-1',
                participants: [this.user.uid, 'vendor123'],
                lastMessage: 'Is the denim jacket still available?',
                lastMessageTime: new Date()
            },
            {
                id: 'demo-chat-2',
                participants: [this.user.uid, 'buyer456'],
                lastMessage: 'Sure, I can meet you at the library.',
                lastMessageTime: new Date(Date.now() - 3600000)
            }
        ];
    }
};

// Initialize
document.addEventListener('DOMContentLoaded', () => Chat.init());
