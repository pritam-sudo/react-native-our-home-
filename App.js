import React, { useEffect, useRef, useState } from 'react';
import { WebView } from 'react-native-webview';
import * as Notifications from 'expo-notifications';
import { Platform, Alert } from 'react-native';

// --- 1. CHANGE THIS ---
// Find your computer's IP address (like 192.168.1.10)
const YOUR_COMPUTER_IP_ADDRESS = '192.168.0.102'; // ⚠️ REPLACE THIS
const MAMP_PORT = '8888'; // MAMP's default port

// This must be the URL to your save-token.php file on your MAMP server
const PHP_BACKEND_URL = `http://${YOUR_COMPUTER_IP_ADDRESS}:${MAMP_PORT}/save-token.php`; 
// Or if your files are in a folder:
// const PHP_BACKEND_URL = `http://${YOUR_COMPUTER_IP_ADDRESS}:${MAMP_PORT}/push_project/save-token.php`; 


// --- 2. YOUR WEBSITE URL ---
const WEBVIEW_START_URL = 'https://ourhome.xo.je/';

// ... (Rest of the App.js code is exactly the same as I sent before) ...

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

async function registerForPushNotificationsAsync() {
  let token;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    Alert.alert('Permission Denied', 'Failed to get push token for push notification!');
    return;
  }

  try {
    token = (await Notifications.getExpoPushTokenAsync()).data;
    console.log("My Expo Push Token:", token);
  } catch (e) {
    Alert.alert('Error', 'Failed to get push token.');
    console.error(e);
    return;
  }

  try {
    console.log("Sending token to:", PHP_BACKEND_URL); // Log the URL
    await fetch(PHP_BACKEND_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        token: token,
      }),
    });
    console.log("Token sent to server successfully.");
  } catch (error) {
    console.error('Error sending token to server:', error);
    Alert.alert('Error', 'Could not send token to local server.');
  }

  return token;
}

export default function App() {
  const [webViewUrl, setWebViewUrl] = useState(WEBVIEW_START_URL);
  const webViewRef = useRef(null);

  useEffect(() => {
    registerForPushNotificationsAsync();

    const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      const url = response.notification.request.content.data.url;
      if (url) {
        console.log('Notification tapped, navigating to:', url);
        setWebViewUrl(url); 
      }
    });

    return () => {
      Notifications.removeNotificationSubscription(responseListener);
    };
  }, []);

  return (
    <WebView
      ref={webViewRef}
      source={{ uri: webViewUrl }}
      style={{ flex: 1 }}
    />
  );
}