import React, { useState, useRef, useCallback } from "react";
import { View, StyleSheet, ActivityIndicator, Pressable, BackHandler, Platform } from "react-native";
import { WebView } from "react-native-webview";
import { useFocusEffect } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import * as SplashScreen from "expo-splash-screen";

import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { Spacing } from "@/constants/theme";

const WEBSITE_URL = "https://salaa.net/";

export default function WebViewScreen() {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const webViewRef = useRef<WebView>(null);

  const handleLoadEnd = useCallback(() => {
    setIsLoading(false);
    SplashScreen.hideAsync();
  }, []);

  const handleLoadStart = useCallback(() => {
    setIsLoading(true);
    setHasError(false);
  }, []);

  const handleError = useCallback(() => {
    setIsLoading(false);
    setHasError(true);
    SplashScreen.hideAsync();
  }, []);

  const handleRetry = useCallback(() => {
    setHasError(false);
    setIsLoading(true);
    webViewRef.current?.reload();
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
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        source={{ uri: WEBSITE_URL }}
        style={styles.webview}
        onLoadStart={handleLoadStart}
        onLoadEnd={handleLoadEnd}
        onError={handleError}
        onHttpError={handleError}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={false}
        scalesPageToFit={true}
        allowsBackForwardNavigationGestures={true}
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
        sharedCookiesEnabled={true}
      />
      {isLoading ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#2C3E50" />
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
    backgroundColor: "#2C3E50",
  },
});
