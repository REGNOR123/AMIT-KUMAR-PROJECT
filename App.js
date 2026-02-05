import { useEffect, useMemo, useState } from "react";
import {
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import Constants from "expo-constants";
import { Buffer } from "buffer";

const VOICES = [
  {
    id: "en-US-JennyNeural",
    label: "Jenny",
    locale: "en-US",
    description: "Warm, friendly voice for product demos.",
  },
  {
    id: "en-US-GuyNeural",
    label: "Guy",
    locale: "en-US",
    description: "Professional narrator for explainers.",
  },
  {
    id: "en-GB-LibbyNeural",
    label: "Libby",
    locale: "en-GB",
    description: "Calm British voice for education.",
  },
  {
    id: "en-AU-NatashaNeural",
    label: "Natasha",
    locale: "en-AU",
    description: "Bright Australian voice for marketing.",
  },
];

const SAMPLE_TEXT =
  "Hello! This is a quick demo of how your text sounds with the selected persona. Adjust the voice and tap Generate.";

const outputFormat = "audio-16khz-32kbitrate-mono-mp3";

export default function App() {
  const [text, setText] = useState("");
  const [selectedVoice, setSelectedVoice] = useState(VOICES[0].id);
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState("Ready to generate audio.");
  const [audioUri, setAudioUri] = useState(null);
  const [sound, setSound] = useState(null);

  const voice = useMemo(
    () => VOICES.find((item) => item.id === selectedVoice),
    [selectedVoice]
  );

  useEffect(() => {
    return () => {
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, [sound]);

  const azureSpeechKey = Constants.expoConfig?.extra?.azureSpeechKey;
  const azureSpeechRegion = Constants.expoConfig?.extra?.azureSpeechRegion;

  const updateStatus = (message) => {
    setStatus(message);
  };

  const buildSsml = () => {
    const escaped = text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\"/g, "&quot;")
      .replace(/'/g, "&apos;");

    return `<?xml version="1.0" encoding="UTF-8"?>\n<speak version="1.0" xml:lang="${
      voice?.locale || "en-US"
    }">\n  <voice name="${selectedVoice}">${escaped}</voice>\n</speak>`;
  };

  const handleGenerate = async () => {
    if (!text.trim()) {
      updateStatus("Please enter some text to convert.");
      return;
    }

    if (!azureSpeechKey || !azureSpeechRegion) {
      updateStatus("Missing Azure Speech credentials in app.json.");
      return;
    }

    setIsLoading(true);
    updateStatus("Generating audio...");

    try {
      const response = await fetch(
        `https://${azureSpeechRegion}.tts.speech.microsoft.com/cognitiveservices/v1`,
        {
          method: "POST",
          headers: {
            "Ocp-Apim-Subscription-Key": azureSpeechKey,
            "Content-Type": "application/ssml+xml",
            "X-Microsoft-OutputFormat": outputFormat,
            "User-Agent": "expo-tts-app",
          },
          body: buildSsml(),
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Azure Speech API request failed.");
      }

      const arrayBuffer = await response.arrayBuffer();
      const base64Audio = Buffer.from(arrayBuffer).toString("base64");
      const fileUri = `${FileSystem.cacheDirectory}speech-${Date.now()}.mp3`;

      await FileSystem.writeAsStringAsync(fileUri, base64Audio, {
        encoding: FileSystem.EncodingType.Base64,
      });

      if (sound) {
        await sound.unloadAsync();
      }

      const { sound: newSound } = await Audio.Sound.createAsync({ uri: fileUri });
      setSound(newSound);
      setAudioUri(fileUri);
      updateStatus("Audio ready! Tap Play or download it.");
    } catch (error) {
      updateStatus("Something went wrong. Check your API key and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlay = async () => {
    if (!sound) {
      updateStatus("Generate audio first.");
      return;
    }

    await sound.replayAsync();
    updateStatus("Playing audio preview.");
  };

  const handleDownload = async () => {
    if (!audioUri) {
      updateStatus("Generate audio first.");
      return;
    }

    const isAvailable = await Sharing.isAvailableAsync();
    if (!isAvailable) {
      updateStatus("Sharing is not available on this device.");
      return;
    }

    await Sharing.shareAsync(audioUri);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Text to Speech Personas</Text>
          <Text style={styles.subtitle}>
            Convert text to speech with Microsoft Azure voices and download the
            audio on Android.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Persona</Text>
          <Text style={styles.sectionDescription}>{voice?.description}</Text>
          <View style={styles.pickerWrapper}>
            <Picker
              selectedValue={selectedVoice}
              onValueChange={setSelectedVoice}
              style={styles.picker}
            >
              {VOICES.map((item) => (
                <Picker.Item
                  key={item.id}
                  label={`${item.label} (${item.locale})`}
                  value={item.id}
                />
              ))}
            </Picker>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Your text</Text>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Paste your script here..."
            multiline
            style={styles.textInput}
          />
          <View style={styles.inlineActions}>
            <TouchableOpacity
              style={styles.ghostButton}
              onPress={() => setText(SAMPLE_TEXT)}
            >
              <Text style={styles.ghostButtonText}>Use sample</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.ghostButton} onPress={() => setText("")}>
              <Text style={styles.ghostButtonText}>Clear</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Actions</Text>
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleGenerate}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryButtonText}>Generate audio</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryButton} onPress={handlePlay}>
              <Text style={styles.secondaryButtonText}>Play</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryButton} onPress={handleDownload}>
              <Text style={styles.secondaryButtonText}>Download</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.status}>{status}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Before you launch</Text>
          <Text style={styles.sectionDescription}>1. Add your Azure Speech key + region to app.json.</Text>
          <Text style={styles.sectionDescription}>2. Run expo start and scan the QR code with Expo Go.</Text>
          <Text style={styles.sectionDescription}>3. Generate audio and share the MP3.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f5f6fb",
  },
  container: {
    padding: 20,
    gap: 16,
  },
  header: {
    gap: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#0f172a",
  },
  subtitle: {
    fontSize: 14,
    color: "#64748b",
    lineHeight: 20,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    shadowColor: "#0f172a",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0f172a",
  },
  sectionDescription: {
    fontSize: 13,
    color: "#64748b",
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    overflow: "hidden",
  },
  picker: {
    height: 48,
  },
  textInput: {
    minHeight: 140,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    padding: 12,
    textAlignVertical: "top",
    color: "#0f172a",
  },
  inlineActions: {
    flexDirection: "row",
    gap: 12,
    flexWrap: "wrap",
  },
  buttonRow: {
    flexDirection: "row",
    gap: 12,
    flexWrap: "wrap",
  },
  primaryButton: {
    backgroundColor: "#4f46e5",
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 999,
    alignItems: "center",
  },
  primaryButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 999,
  },
  secondaryButtonText: {
    color: "#0f172a",
    fontWeight: "600",
  },
  ghostButton: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  ghostButtonText: {
    color: "#4f46e5",
    fontWeight: "600",
  },
  status: {
    fontSize: 13,
    color: "#475569",
  },
});
