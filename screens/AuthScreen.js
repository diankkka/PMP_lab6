// ============================================
// ФАЙЛ 4: screens/AuthScreen.js (ОНОВЛЕНИЙ)
// ============================================
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../config/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AuthScreen = ({ onAuthSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleAuth = async () => {
    const cleanEmail = email.trim();
    const cleanPassword = password.trim();

    if (!cleanEmail || !cleanPassword) {
      Alert.alert('Помилка', 'Заповніть всі поля');
      return;
    }

    setLoading(true);

    try {
      let userCredential;

      console.log('📥 Спроба увійти/зареєструвати:', { cleanEmail, cleanPasswordLength: cleanPassword.length });

      if (isLogin) {
        userCredential = await signInWithEmailAndPassword(auth, cleanEmail, cleanPassword);
        Alert.alert('Успіх', 'Ви успішно увійшли!');
      } else {
        userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, cleanPassword);
        Alert.alert('Успіх', 'Акаунт створено!');
      }
      const user = userCredential.user;
      await AsyncStorage.setItem('user_uid', user.uid);
      onAuthSuccess(user); // передаємо в App.js


      onAuthSuccess(userCredential.user);

    } catch (error) {
      console.error('❌ Помилка авторизації:', error);

      let message = 'Невідома помилка';

      switch (error.code) {
        case 'auth/email-already-in-use':
          message = 'Ця email адреса вже використовується';
          break;
        case 'auth/invalid-email':
          message = 'Невірний формат email';
          break;
        case 'auth/weak-password':
          message = 'Пароль занадто слабкий (мінімум 6 символів)';
          break;
        case 'auth/user-not-found':
          message = 'Користувача не знайдено';
          break;
        case 'auth/wrong-password':
          message = 'Невірний пароль';
          break;
      }

      Alert.alert('Помилка', message);
    } finally {
      setLoading(false);
    }
    
  };

  return (
    <KeyboardAvoidingView 
      style={authStyles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={authStyles.content}>
        <Text style={authStyles.logo}>🧭</Text>
        <Text style={authStyles.title}>Магнітометр-Компас</Text>
        <Text style={authStyles.subtitle}>
          {isLogin ? 'Вхід в систему' : 'Реєстрація'}
        </Text>

        <TextInput
          style={authStyles.input}
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          editable={!loading}
        />

        <TextInput
          style={authStyles.input}
          placeholder="Пароль"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          editable={!loading}
        />

        <TouchableOpacity
          style={[authStyles.button, loading && authStyles.buttonDisabled]}
          onPress={handleAuth}
          disabled={loading}
        >
          <Text style={authStyles.buttonText}>
            {loading ? 'Завантаження...' : (isLogin ? 'Увійти' : 'Зареєструватися')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={authStyles.switchButton}
          onPress={() => setIsLogin(!isLogin)}
          disabled={loading}
        >
          <Text style={authStyles.switchText}>
            {isLogin ? 'Немає акаунту? Зареєструватися' : 'Вже є акаунт? Увійти'}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const authStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  logo: {
    fontSize: 80,
    textAlign: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#e74c3c',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    textAlign: 'center',
    color: '#666',
    marginBottom: 32,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  button: {
    backgroundColor: '#e74c3c',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    backgroundColor: '#95a5a6',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  switchButton: {
    marginTop: 24,
    alignItems: 'center',
  },
  switchText: {
    color: '#3498db',
    fontSize: 16,
  },
});

export default AuthScreen;
