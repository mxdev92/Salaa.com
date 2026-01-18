import React, { useState, useRef, useCallback, useEffect } from "react";
import { View, StyleSheet, ActivityIndicator, BackHandler, Platform, Linking, StatusBar } from "react-native";
import { WebView, WebViewMessageEvent } from "react-native-webview";
import { useFocusEffect } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as SplashScreen from "expo-splash-screen";
import * as Location from "expo-location";

import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { Spacing } from "@/constants/theme";

const WEBSITE_URL = "https://salaa.net/";

const GEOLOCATION_OVERRIDE_SCRIPT = `
(function() {
  if (window.__geoLocationInjected) return;
  window.__geoLocationInjected = true;
  
  const originalGetCurrentPosition = navigator.geolocation.getCurrentPosition.bind(navigator.geolocation);
  const originalWatchPosition = navigator.geolocation.watchPosition.bind(navigator.geolocation);
  
  window.__geoCallbacks = {};
  window.__geoWatchCallbacks = {};
  let callbackId = 0;
  let watchId = 0;
  
  navigator.geolocation.getCurrentPosition = function(success, error, options) {
    const id = callbackId++;
    window.__geoCallbacks[id] = { success, error };
    window.ReactNativeWebView.postMessage(JSON.stringify({
      type: 'getCurrentPosition',
      id: id,
      options: options
    }));
  };
  
  navigator.geolocation.watchPosition = function(success, error, options) {
    const id = watchId++;
    window.__geoWatchCallbacks[id] = { success, error };
    window.ReactNativeWebView.postMessage(JSON.stringify({
      type: 'watchPosition',
      id: id,
      options: options
    }));
    return id;
  };
  
  navigator.geolocation.clearWatch = function(id) {
    delete window.__geoWatchCallbacks[id];
    window.ReactNativeWebView.postMessage(JSON.stringify({
      type: 'clearWatch',
      id: id
    }));
  };
  
  window.__receiveLocation = function(id, type, coords, error) {
    const callbacks = type === 'watch' ? window.__geoWatchCallbacks : window.__geoCallbacks;
    const callback = callbacks[id];
    if (!callback) return;
    
    if (error) {
      if (callback.error) {
        callback.error({
          code: error.code || 1,
          message: error.message || 'Location error'
        });
      }
    } else {
      callback.success({
        coords: {
          latitude: coords.latitude,
          longitude: coords.longitude,
          altitude: coords.altitude,
          accuracy: coords.accuracy,
          altitudeAccuracy: coords.altitudeAccuracy,
          heading: coords.heading,
          speed: coords.speed
        },
        timestamp: Date.now()
      });
    }
    
    if (type !== 'watch') {
      delete callbacks[id];
    }
  };
  
  true;
})();
`;

export default function WebViewScreen() {
  const insets = useSafeAreaInsets();
  const [initialLoading, setInitialLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [locationPermission, requestLocationPermission] = Location.useForegroundPermissions();
  const webViewRef = useRef<WebView>(null);
  const watchPositionIntervals = useRef<{ [key: number]: NodeJS.Timeout }>({});
  const hasLoadedOnce = useRef(false);

  const handleLoadEnd = useCallback(() => {
    if (!hasLoadedOnce.current) {
      hasLoadedOnce.current = true;
      setInitialLoading(false);
      SplashScreen.hideAsync();
    }
  }, []);

  const handleLoadStart = useCallback(() => {
    setHasError(false);
  }, []);

  const handleError = useCallback(() => {
    setInitialLoading(false);
    setHasError(true);
    SplashScreen.hideAsync();
  }, []);

  const handleRetry = useCallback(() => {
    setHasError(false);
    hasLoadedOnce.current = false;
    setInitialLoading(true);
    webViewRef.current?.reload();
  }, []);

  const getLocation = useCallback(async () => {
    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      return {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        altitude: location.coords.altitude,
        accuracy: location.coords.accuracy,
        altitudeAccuracy: location.coords.altitudeAccuracy,
        heading: location.coords.heading,
        speed: location.coords.speed,
      };
    } catch (error) {
      throw error;
    }
  }, []);

  const sendLocationToWebView = useCallback((id: number, type: string, coords: any, error?: any) => {
    const script = error
      ? `window.__receiveLocation(${id}, '${type}', null, ${JSON.stringify(error)}); true;`
      : `window.__receiveLocation(${id}, '${type}', ${JSON.stringify(coords)}, null); true;`;
    webViewRef.current?.injectJavaScript(script);
  }, []);

  const handleMessage = useCallback(async (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      
      if (data.type === 'getCurrentPosition') {
        if (!locationPermission?.granted) {
          const result = await requestLocationPermission();
          if (!result.granted) {
            sendLocationToWebView(data.id, 'current', null, { code: 1, message: 'Permission denied' });
            return;
          }
        }
        
        try {
          const coords = await getLocation();
          sendLocationToWebView(data.id, 'current', coords);
        } catch (error: any) {
          sendLocationToWebView(data.id, 'current', null, { code: 2, message: error.message });
        }
      }
      
      if (data.type === 'watchPosition') {
        if (!locationPermission?.granted) {
          const result = await requestLocationPermission();
          if (!result.granted) {
            sendLocationToWebView(data.id, 'watch', null, { code: 1, message: 'Permission denied' });
            return;
          }
        }
        
        const sendUpdate = async () => {
          try {
            const coords = await getLocation();
            sendLocationToWebView(data.id, 'watch', coords);
          } catch (error: any) {
            sendLocationToWebView(data.id, 'watch', null, { code: 2, message: error.message });
          }
        };
        
        sendUpdate();
        watchPositionIntervals.current[data.id] = setInterval(sendUpdate, 5000);
      }
      
      if (data.type === 'clearWatch') {
        if (watchPositionIntervals.current[data.id]) {
          clearInterval(watchPositionIntervals.current[data.id]);
          delete watchPositionIntervals.current[data.id];
        }
      }
    } catch (error) {
    }
  }, [locationPermission, requestLocationPermission, getLocation, sendLocationToWebView]);

  useEffect(() => {
    return () => {
      Object.values(watchPositionIntervals.current).forEach(clearInterval);
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS === "android") {
        const onBackPress = () => {
          if (webViewRef.current) {
            webViewRef.current.goBack();
            return true;
          }
          return false;
        };

        BackHandler.addEventListener("hardwareBackPress", onBackPress);
        return () => BackHandler.removeEventListener("hardwareBackPress", onBackPress);
      }
    }, [])
  );

  if (hasError) {
    return (
      <View style={styles.errorContainer}>
        <Feather name="wifi-off" size={64} color="#6B7280" />
        <ThemedText style={styles.errorTitle}>Unable to load Salaa.net</ThemedText>
        <ThemedText style={styles.errorMessage}>Check your internet connection</ThemedText>
        <Button onPress={handleRetry} style={styles.retryButton}>
          Try Again
        </Button>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <WebView
        ref={webViewRef}
        source={{ uri: WEBSITE_URL }}
        style={styles.webview}
        onLoadStart={handleLoadStart}
        onLoadEnd={handleLoadEnd}
        onError={handleError}
        onHttpError={handleError}
        onMessage={handleMessage}
        injectedJavaScript={GEOLOCATION_OVERRIDE_SCRIPT}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={false}
        scalesPageToFit={true}
        allowsBackForwardNavigationGestures={true}
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
        sharedCookiesEnabled={true}
        geolocationEnabled={true}
        javaScriptCanOpenWindowsAutomatically={true}
        setSupportMultipleWindows={false}
        thirdPartyCookiesEnabled={true}
        mixedContentMode="always"
        allowsFullscreenVideo={true}
        allowFileAccess={true}
        cacheEnabled={true}
        incognito={false}
        onShouldStartLoadWithRequest={(request) => {
          return true;
        }}
      />
      {initialLoading ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#22C55E" />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  webview: {
    flex: 1,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },
  errorContainer: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing["2xl"],
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1A1A1A",
    marginTop: Spacing.xl,
    marginBottom: Spacing.sm,
  },
  errorMessage: {
    fontSize: 15,
    color: "#6B7280",
    marginBottom: Spacing["2xl"],
  },
  retryButton: {
    paddingHorizontal: Spacing["3xl"],
    backgroundColor: "#22C55E",
  },
});
