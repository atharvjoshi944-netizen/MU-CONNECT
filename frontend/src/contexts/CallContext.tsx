import React, { createContext, useContext, useState, useEffect, useRef, ReactNode, useCallback } from 'react';
import { useChat } from './ChatContext';
import { useAuth } from './AuthContext';

interface CallState {
  isCalling: boolean;
  incomingCall: any | null; // { sender_id, sender_username, call_type, offer }
  callType: 'audio' | 'video' | null;
  remoteStream: MediaStream | null;
  localStream: MediaStream | null;
}

interface CallContextType extends CallState {
  startCall: (receiverId: number, receiverUsername: string, type: 'audio' | 'video') => void;
  acceptCall: () => void;
  rejectCall: () => void;
  endCall: () => void;
  toggleAudio: () => void;
  toggleVideo: () => void;
  isAudioMuted: boolean;
  isVideoMuted: boolean;
  remoteUser: { id: number; username: string } | null;
}

const CallContext = createContext<CallContextType | undefined>(undefined);

export const useCall = () => {
  const context = useContext(CallContext);
  if (!context) throw new Error("useCall must be used within CallProvider");
  return context;
};

// Public STUN servers for NAT traversal
const configuration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
};

export const CallProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { incomingCallSignal, setIncomingCallSignal, sendCallSignal } = useChat();

  const [state, setState] = useState<CallState>({
    isCalling: false,
    incomingCall: null,
    callType: null,
    remoteStream: null,
    localStream: null,
  });

  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  const [remoteUser, setRemoteUser] = useState<{ id: number; username: string } | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  // Setup/Reset RTCPeerConnection
  const getPeerConnection = useCallback(() => {
    if (pcRef.current) return pcRef.current;
    
    const pc = new RTCPeerConnection(configuration);
    
    pc.onicecandidate = (event) => {
      if (event.candidate && remoteUser) {
        sendCallSignal({
          type: 'call_ice_candidate',
          receiver_id: remoteUser.id,
          candidate: event.candidate
        });
      }
    };

    pc.ontrack = (event) => {
      setState(prev => ({ ...prev, remoteStream: event.streams[0] }));
    };

    pc.oniceconnectionstatechange = () => {
      if (pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed') {
        endCallLocal();
      }
    };

    pcRef.current = pc;
    return pc;
  }, [remoteUser, sendCallSignal]);

  const endCallLocal = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(t => t.stop());
      localStreamRef.current = null;
    }
    setState({
      isCalling: false,
      incomingCall: null,
      callType: null,
      remoteStream: null,
      localStream: null
    });
    setRemoteUser(null);
    setIsAudioMuted(false);
    setIsVideoMuted(false);
    setIncomingCallSignal(null);
  }, [setIncomingCallSignal]);


  // Handle incoming signals from ChatContext
  useEffect(() => {
    if (!incomingCallSignal || !user) return;

    const handleSignal = async () => {
      const type = incomingCallSignal.type;
      
      try {
        if (type === 'call_offer') {
          // If we're already in a call, reject
          if (state.isCalling || state.incomingCall) {
            sendCallSignal({
              type: 'call_reject',
              receiver_id: incomingCallSignal.sender_id
            });
            return;
          }
          
          setState(prev => ({
            ...prev,
            incomingCall: incomingCallSignal,
            callType: incomingCallSignal.call_type
          }));
          setRemoteUser({ id: incomingCallSignal.sender_id, username: 'Caller' }); // ideally pass username in signal
        } 
        
        else if (type === 'call_answer' && state.isCalling && pcRef.current) {
          const answer = new RTCSessionDescription(incomingCallSignal.answer);
          await pcRef.current.setRemoteDescription(answer);
        }

        else if (type === 'call_ice_candidate' && pcRef.current) {
          try {
            await pcRef.current.addIceCandidate(new RTCIceCandidate(incomingCallSignal.candidate));
          } catch (e) {
             console.error("Error adding received ice candidate", e);
          }
        }

        else if (type === 'call_reject') {
          endCallLocal();
          alert('Call was rejected');
        }

        else if (type === 'call_end') {
          endCallLocal();
        }
      } catch (err) {
        console.error('WebRTC Error:', err);
      }
      
      // Clear signal after processing
      setIncomingCallSignal(null);
    };

    handleSignal();
  }, [incomingCallSignal, state.isCalling, state.incomingCall, endCallLocal, sendCallSignal, setIncomingCallSignal, user]);

  const startCall = async (receiverId: number, receiverUsername: string, type: 'audio' | 'video') => {
    try {
      setRemoteUser({ id: receiverId, username: receiverUsername });
      setState(prev => ({ ...prev, isCalling: true, callType: type }));
      
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: type === 'video'
      });
      
      localStreamRef.current = stream;
      setState(prev => ({ ...prev, localStream: stream }));

      const pc = getPeerConnection();
      stream.getTracks().forEach(track => pc.addTrack(track, stream));

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      sendCallSignal({
        type: 'call_offer',
        receiver_id: receiverId,
        call_type: type,
        offer
      });
    } catch (err) {
      console.error('Error starting call:', err);
      alert('Could not access microphone/camera');
      endCallLocal();
    }
  };

  const acceptCall = async () => {
    if (!state.incomingCall) return;
    
    try {
      const { sender_id, call_type, offer } = state.incomingCall;
      setState(prev => ({ ...prev, isCalling: true, incomingCall: null, callType: call_type }));
      
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: call_type === 'video'
      });
      
      localStreamRef.current = stream;
      setState(prev => ({ ...prev, localStream: stream }));

      const pc = getPeerConnection();
      stream.getTracks().forEach(track => pc.addTrack(track, stream));

      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      sendCallSignal({
        type: 'call_answer',
        receiver_id: sender_id,
        answer
      });
      
    } catch (err) {
      console.error('Error accepting call:', err);
      rejectCall();
    }
  };

  const rejectCall = () => {
    if (state.incomingCall) {
      sendCallSignal({
        type: 'call_reject',
        receiver_id: state.incomingCall.sender_id
      });
    }
    endCallLocal();
  };

  const endCall = () => {
    if (remoteUser) {
      sendCallSignal({
        type: 'call_end',
        receiver_id: remoteUser.id
      });
    }
    endCallLocal();
  };

  const toggleAudio = () => {
    if (localStreamRef.current) {
      const audioTracks = localStreamRef.current.getAudioTracks();
      if (audioTracks.length > 0) {
        audioTracks[0].enabled = !audioTracks[0].enabled;
        setIsAudioMuted(!audioTracks[0].enabled);
      }
    }
  };

  const toggleVideo = () => {
    if (localStreamRef.current) {
      const videoTracks = localStreamRef.current.getVideoTracks();
      if (videoTracks.length > 0) {
        videoTracks[0].enabled = !videoTracks[0].enabled;
        setIsVideoMuted(!videoTracks[0].enabled);
      }
    }
  };

  return (
    <CallContext.Provider value={{
      ...state,
      startCall,
      acceptCall,
      rejectCall,
      endCall,
      toggleAudio,
      toggleVideo,
      isAudioMuted,
      isVideoMuted,
      remoteUser
    }}>
      {children}
    </CallContext.Provider>
  );
};
