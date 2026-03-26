
// Mock Firebase implementation for development
// This simulates Firebase Auth and Firestore without requiring real Firebase credentials

// Mock Firebase configuration for development
const firebaseConfig = {
  apiKey: "mock-api-key",
  authDomain: "mock-project.firebaseapp.com",
  projectId: "mock-project",
  storageBucket: "mock-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef123456"
};

// Mock user storage
interface MockUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
}

let mockUsers: MockUser[] = [];
let currentMockUser: MockUser | null = null;
let authStateListeners: ((user: MockUser | null) => void)[] = [];

// Load persisted user on initialization
const loadPersistedUser = () => {
  try {
    const persistedUser = localStorage.getItem('mockAuth_currentUser');
    if (persistedUser) {
      currentMockUser = JSON.parse(persistedUser);
    }
    const persistedUsers = localStorage.getItem('mockAuth_users');
    if (persistedUsers) {
      mockUsers = JSON.parse(persistedUsers);
    }
  } catch (error) {
    console.error('Error loading persisted data:', error);
  }
};

// Save current user to localStorage
const persistUser = (user: MockUser | null) => {
  try {
    if (user) {
      localStorage.setItem('mockAuth_currentUser', JSON.stringify(user));
    } else {
      localStorage.removeItem('mockAuth_currentUser');
    }
  } catch (error) {
    console.error('Error persisting user:', error);
  }
};

// Save users list to localStorage
const persistUsers = () => {
  try {
    localStorage.setItem('mockAuth_users', JSON.stringify(mockUsers));
  } catch (error) {
    console.error('Error persisting users:', error);
  }
};

// Initialize persisted user
loadPersistedUser();

// Helper function to notify all listeners
const notifyAuthStateListeners = () => {
  authStateListeners.forEach(callback => callback(currentMockUser));
};

// Mock authentication functions
export const signInWithEmail = async (email: string, password: string) => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1000));

  const user = mockUsers.find(u => u.email === email);
  if (!user) {
    throw new Error("User not found. Please check your email or sign up.");
  }

  // In a real app, you'd verify the password hash
  // For demo purposes, we'll just accept any password for existing users
  currentMockUser = user;
  persistUser(user);
  notifyAuthStateListeners();
  return { user };
};

export const signUpWithEmail = async (email: string, password: string) => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Check if user already exists
  if (mockUsers.find(u => u.email === email)) {
    throw new Error("An account with this email already exists.");
  }

  // Create new user
  const newUser: MockUser = {
    uid: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    email,
    displayName: email.split('@')[0], // Use email prefix as display name
  };

  mockUsers.push(newUser);
  currentMockUser = newUser;
  persistUser(newUser);
  persistUsers();
  notifyAuthStateListeners();
  return { user: newUser };
};

export const signInWithGoogle = async () => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Create a mock Google user
  const googleUser: MockUser = {
    uid: `google_${Date.now()}`,
    email: "google.user@example.com",
    displayName: "Google User",
    photoURL: "https://via.placeholder.com/150"
  };

  mockUsers.push(googleUser);
  currentMockUser = googleUser;
  persistUser(googleUser);
  persistUsers();
  notifyAuthStateListeners();
  return { user: googleUser };
};

export const signOut = async () => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 500));
  currentMockUser = null;
  persistUser(null);
  notifyAuthStateListeners();
};

export const resetPassword = async (email: string) => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1000));

  const user = mockUsers.find(u => u.email === email);
  if (!user) {
    throw new Error("No account found with this email address.");
  }

  // In a real app, this would send a reset email
  console.log(`Password reset email would be sent to ${email}`);
};

export const updateUserProfile = async (user: any, displayName: string, photoURL?: string) => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 500));

  if (currentMockUser) {
    currentMockUser.displayName = displayName;
    if (photoURL) {
      currentMockUser.photoURL = photoURL;
    }
    persistUser(currentMockUser);
    
    // Also update in mockUsers list
    const userIndex = mockUsers.findIndex(u => u.uid === currentMockUser!.uid);
    if (userIndex !== -1) {
      mockUsers[userIndex].displayName = displayName;
      if (photoURL) {
        mockUsers[userIndex].photoURL = photoURL;
      }
      persistUsers();
    }
  }
};

// Mock auth state listener
export const onAuthStateChanged = (callback: (user: MockUser | null) => void) => {
  // Add listener to the list
  authStateListeners.push(callback);
  
  // Immediately call with current state
  callback(currentMockUser);

  // Return unsubscribe function
  return () => {
    const index = authStateListeners.indexOf(callback);
    if (index > -1) {
      authStateListeners.splice(index, 1);
    }
  };
};

// Mock Firestore (simplified)
export const db = {
  collection: (name: string) => ({
    doc: (id: string) => ({
      set: async (data: any) => {
        console.log(`Mock Firestore: Setting ${name}/${id}`, data);
        await new Promise(resolve => setTimeout(resolve, 300));
      },
      get: async () => {
        console.log(`Mock Firestore: Getting ${name}/${id}`);
        await new Promise(resolve => setTimeout(resolve, 300));
        return { exists: false, data: () => ({}) };
      }
    })
  })
};

// Export types for compatibility
export type User = MockUser;

// --- Mock Requests API ---
export interface ConnectionRequest {
  id: string;
  fromUid: string;
  toUid: string;
  status: 'pending' | 'accepted' | 'rejected';
  timestamp: number;
}

export const sendRequest = async (fromUid: string, toUid: string) => {
  await new Promise(resolve => setTimeout(resolve, 300));
  const requests = JSON.parse(localStorage.getItem('mock_requests') || '[]');
  
  // Check if request already exists
  const existing = requests.find((r: ConnectionRequest) => 
    (r.fromUid === fromUid && r.toUid === toUid) || 
    (r.fromUid === toUid && r.toUid === fromUid)
  );
  
  if (existing) {
    throw new Error('A request or connection already exists between these users.');
  }

  const newReq: ConnectionRequest = {
    id: `req_${Date.now()}`,
    fromUid,
    toUid,
    status: 'pending',
    timestamp: Date.now()
  };
  
  requests.push(newReq);
  localStorage.setItem('mock_requests', JSON.stringify(requests));
  return newReq;
};

export const getRequests = async (uid: string) => {
  await new Promise(resolve => setTimeout(resolve, 300));
  const requests = JSON.parse(localStorage.getItem('mock_requests') || '[]');
  return requests.filter((r: ConnectionRequest) => r.toUid === uid || r.fromUid === uid);
};

export const updateRequestStatus = async (reqId: string, status: 'accepted' | 'rejected') => {
  await new Promise(resolve => setTimeout(resolve, 300));
  const requests = JSON.parse(localStorage.getItem('mock_requests') || '[]');
  const reqIndex = requests.findIndex((r: ConnectionRequest) => r.id === reqId);
  
  if (reqIndex !== -1) {
    requests[reqIndex].status = status;
    localStorage.setItem('mock_requests', JSON.stringify(requests));
  }
};

// --- Mock Messages API ---
export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  text: string;
  timestamp: number;
}

export const sendMessage = async (senderId: string, receiverId: string, text: string) => {
  await new Promise(resolve => setTimeout(resolve, 100));
  const messages = JSON.parse(localStorage.getItem('mock_messages') || '[]');
  const newMsg: Message = {
    id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    senderId,
    receiverId,
    text,
    timestamp: Date.now()
  };
  messages.push(newMsg);
  localStorage.setItem('mock_messages', JSON.stringify(messages));
  return newMsg;
};

export const getMessages = async (uid1: string, uid2: string) => {
  await new Promise(resolve => setTimeout(resolve, 100));
  const messages = JSON.parse(localStorage.getItem('mock_messages') || '[]');
  return messages.filter((m: Message) => 
    (m.senderId === uid1 && m.receiverId === uid2) || 
    (m.senderId === uid2 && m.receiverId === uid1)
  ).sort((a: Message, b: Message) => a.timestamp - b.timestamp);
};

export const getConversations = async (uid: string) => {
  await new Promise(resolve => setTimeout(resolve, 300));
  const messages = JSON.parse(localStorage.getItem('mock_messages') || '[]');
  const requests = JSON.parse(localStorage.getItem('mock_requests') || '[]');
  
  const connectedUids = new Set<string>();
  
  requests.forEach((r: ConnectionRequest) => {
    if (r.status === 'accepted') {
      if (r.fromUid === uid) connectedUids.add(r.toUid);
      if (r.toUid === uid) connectedUids.add(r.fromUid);
    }
  });

  messages.forEach((m: Message) => {
    if (m.senderId === uid) connectedUids.add(m.receiverId);
    if (m.receiverId === uid) connectedUids.add(m.senderId);
  });

  return Array.from(connectedUids);
};

export const getAllUsers = async () => {
  await new Promise(resolve => setTimeout(resolve, 300));
  const persistedUsers = localStorage.getItem('mockAuth_users');
  if (!persistedUsers) return [];
  
  const users = JSON.parse(persistedUsers);
  return users.map((u: any) => {
    const profile = localStorage.getItem(`profile_${u.uid}`);
    if (profile) {
      return { ...u, ...JSON.parse(profile) };
    }
    return u;
  });
};

export const getUserById = async (uid: string) => {
  await new Promise(resolve => setTimeout(resolve, 100));
  
  // Try to get full profile first
  const profile = localStorage.getItem(`profile_${uid}`);
  if (profile) return JSON.parse(profile);

  // If not in profile, check mockAuth_users
  const persistedUsers = localStorage.getItem('mockAuth_users');
  if (persistedUsers) {
    const users = JSON.parse(persistedUsers);
    const user = users.find((u: any) => u.uid === uid);
    if (user) return user;
  }

  // Handle dummy profiles for the UI so requests panel can render
  if (uid.startsWith('dummy_')) {
    const dummyId = parseInt(uid.replace('dummy_', ''), 10);
    const defaultDummyUsers = [
      { id: 1, name: "John Doe", avatar: "https://via.placeholder.com/150", role: "Frontend Developer" },
      { id: 2, name: "Jane Smith", avatar: "https://via.placeholder.com/150", role: "Backend Developer" },
      { id: 3, name: "Alex Johnson", avatar: "https://via.placeholder.com/150", role: "UI/UX Designer" },
      { id: 4, name: "Maria Garcia", avatar: "https://via.placeholder.com/150", role: "Data Scientist" },
    ];
    const dummyMatch = defaultDummyUsers.find(d => d.id === dummyId);
    
    return {
      uid,
      displayName: dummyMatch?.name || "Platform Match",
      photoURL: dummyMatch?.avatar || "https://via.placeholder.com/150",
      occupation: dummyMatch?.role || "Professional",
      email: `dummy_${dummyId}@example.com`
    };
  }

  return null;
};
