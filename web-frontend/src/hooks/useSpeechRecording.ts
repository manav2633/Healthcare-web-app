import { useState, useCallback } from "react";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";

export const useSpeechRecording = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);
  const [isProcessingSpeech, setIsProcessingSpeech] = useState(false);
  const [transcribedText, setTranscribedText] = useState("");
  const [showSpeechModal, setShowSpeechModal] = useState(false);

  const sendAudioToServer = useCallback(async (audioBlob: Blob) => {
    try {
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);

      reader.onloadend = async () => {
        const base64Audio = reader.result?.toString().split(",")[1];

        if (!base64Audio) {
          toast.error("Failed to process audio");
          setIsProcessingSpeech(false);
          return;
        }

        const res = await fetcher(
          { path: "/user/speech-to-text" },
          { json: { audioBase64: base64Audio } }
        );

        setIsProcessingSpeech(false);

        if (res.success && res.text) {
          setTranscribedText(res.text);
        } else {
          toast.error(res.message || "Speech processing failed");
        }
      };

      reader.onerror = () => {
        toast.error("Failed to read audio file");
        setIsProcessingSpeech(false);
        setShowSpeechModal(false);
      };
    } catch (err: any) {
      toast.error(err.message || "Failed to send audio");
      setIsProcessingSpeech(false);
      setShowSpeechModal(false);
      console.error(err);
    }
  }, []);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => {
        chunks.push(e.data);
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(chunks, { type: "audio/wav" });
        stream.getTracks().forEach((track) => track.stop());
        await sendAudioToServer(audioBlob);
      };

      recorder.start();
      setMediaRecorder(recorder);
      setAudioChunks(chunks);
      setIsRecording(true);
    } catch (err) {
      toast.error("Microphone access denied or not available");
      console.error(err);
    }
  }, [sendAudioToServer]);

  const stopRecording = useCallback(() => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop();
      setIsRecording(false);
      setShowSpeechModal(true);
      setIsProcessingSpeech(true);
    }
  }, [mediaRecorder, isRecording]);

  const resetSpeech = useCallback(() => {
    setShowSpeechModal(false);
    setTranscribedText("");
    setIsProcessingSpeech(false);
  }, []);

  return {
    isRecording,
    isProcessingSpeech,
    transcribedText,
    showSpeechModal,
    startRecording,
    stopRecording,
    resetSpeech,
    setTranscribedText,
    setShowSpeechModal,
    setIsProcessingSpeech,
  };
};