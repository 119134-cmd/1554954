import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  signInWithPopup,
  GoogleAuthProvider,
  updateProfile,
  AuthError
} from 'firebase/auth';
import { auth } from '../firebase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  loginWithEmail: (email: string, password: string) => Promise<User>;
  registerWithEmail: (email: string, password: string, displayName: string) => Promise<User>;
  loginWithGoogle: () => Promise<User>;
  logout: () => Promise<void>;
  errorMsg: string | null;
  setErrorMsg: (msg: string | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    }, (error) => {
      console.error('onAuthStateChanged error:', error);
      setErrorMsg(error.message);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const loginWithEmail = async (email: string, password: string) => {
    setErrorMsg(null);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      return userCredential.user;
    } catch (error) {
      const err = error as AuthError;
      let msg = '登入失敗，請檢查電子郵件或密碼';
      if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        msg = '密碼錯誤或登入資訊無效';
      } else if (err.code === 'auth/user-not-found') {
        msg = '此電子郵件尚未註冊';
      } else if (err.code === 'auth/invalid-email') {
        msg = '無效的電子郵件格式';
      } else {
        msg = err.message;
      }
      setErrorMsg(msg);
      throw error;
    }
  };

  const registerWithEmail = async (email: string, password: string, displayName: string) => {
    setErrorMsg(null);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(userCredential.user, { displayName });
      // Force user refresh to get display name
      const updatedUser = auth.currentUser;
      if (updatedUser) {
        setUser({ ...updatedUser });
      }
      return userCredential.user;
    } catch (error) {
      const err = error as AuthError;
      let msg = '註冊失敗';
      if (err.code === 'auth/email-already-in-use') {
        msg = '此電子郵件已被註冊';
      } else if (err.code === 'auth/weak-password') {
        msg = '密碼强度不足，請至少輸入 6 個字元';
      } else if (err.code === 'auth/invalid-email') {
        msg = '無效的電子郵件格式';
      } else {
        msg = err.message;
      }
      setErrorMsg(msg);
      throw error;
    }
  };

  const loginWithGoogle = async () => {
    setErrorMsg(null);
    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      return userCredential.user;
    } catch (error) {
      const err = error as AuthError;
      let msg = 'Google 登入失敗';
      if (err.code !== 'auth/popup-closed-by-user') {
        msg = err.message;
      } else {
        msg = '登入視窗已被關閉';
      }
      setErrorMsg(msg);
      throw error;
    }
  };

  const logout = async () => {
    setErrorMsg(null);
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Signout error:', error);
      setErrorMsg('登出時發生錯誤');
      throw error;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        logout,
        errorMsg,
        setErrorMsg
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
