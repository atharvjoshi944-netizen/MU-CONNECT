import React, { useEffect, useRef } from 'react';
import { useCall } from '../contexts/CallContext';

const CallOverlay: React.FC = () => {
  const { 
    isCalling, 
    incomingCall, 
    callType, 
    localStream, 
    remoteStream, 
    acceptCall, 
    rejectCall, 
    endCall, 
    toggleAudio, 
    toggleVideo, 
    isAudioMuted, 
    isVideoMuted,
    remoteUser
  } = useCall();

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  // Bind streams to video tags
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);


  // Case 1: Not calling and no incoming call. Render nothing.
  if (!isCalling && !incomingCall) return null;

  // Case 2: Ringing Incoming Call
  if (incomingCall && !isCalling) {
    return (
      <div className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-xl flex items-center justify-center p-4 shadow-2xl">
        <div className="bg-slate-900 border border-white/10 rounded-3xl p-8 flex flex-col items-center max-w-sm w-full relative overflow-hidden">
           {/* Ringing Animation Ring */}
           <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-indigo-500/20 rounded-full animate-ping"></div>
           
           <div className="w-24 h-24 bg-gradient-to-tr from-indigo-600 to-purple-600 rounded-full flex items-center justify-center text-4xl font-bold text-white shadow-2xl mb-6 relative z-10 border-4 border-slate-800">
             {incomingCall.sender_username ? incomingCall.sender_username.charAt(0).toUpperCase() : '?'}
           </div>
           
           <h3 className="text-2xl font-bold text-white mb-1 z-10">{incomingCall.sender_username || 'User'}</h3>
           <p className="text-indigo-400 font-medium mb-10 z-10">Incoming {incomingCall.call_type === 'video' ? 'Video' : 'Audio'} Call...</p>
           
           <div className="flex gap-6 w-full justify-center z-10">
             <button onClick={rejectCall} className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center text-white shadow-[0_0_20px_rgba(239,68,68,0.4)] transition-transform hover:scale-110">
               <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 8l-8 8m0-8l8 8" /></svg>
             </button>
             <button onClick={acceptCall} className="w-16 h-16 rounded-full bg-emerald-500 hover:bg-emerald-600 flex items-center justify-center text-white shadow-[0_0_20px_rgba(16,185,129,0.4)] transition-transform hover:scale-110">
               <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path></svg>
             </button>
           </div>
        </div>
      </div>
    );
  }

  // Case 3: Active Call (Outgoing Ringing or Connected)
  return (
    <div className="fixed inset-0 z-[100] bg-black flex flex-col md:flex-row overflow-hidden">
      
      {/* Remote View */}
      <div className="flex-1 relative bg-slate-900 flex items-center justify-center overflow-hidden">
        {remoteStream && callType === 'video' ? (
          <video 
            ref={remoteVideoRef} 
            autoPlay 
            playsInline 
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center z-10">
            <div className="w-32 h-32 bg-indigo-600 rounded-full flex items-center justify-center text-5xl font-bold text-white shadow-2xl mb-4 border-4 border-indigo-400/30">
              {remoteUser?.username.charAt(0).toUpperCase()}
            </div>
            <h2 className="text-3xl font-bold text-white mb-2">{remoteUser?.username}</h2>
            <p className="text-indigo-400 font-medium tracking-widest uppercase text-sm">
              {!remoteStream ? 'Connecting...' : 'Call in progress'}
            </p>
            {/* Audio element for remote stream if it's strictly audio */}
            {remoteStream && <video ref={remoteVideoRef} autoPlay playsInline className="hidden" />}
          </div>
        )}
        
        {/* Top Overlay Gradient */}
        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-black/60 to-transparent pointer-events-none"></div>
      </div>

      {/* Picture in Picture Local View */}
      {callType === 'video' && (
        <div className="absolute top-4 right-4 md:bottom-24 md:top-auto md:right-8 w-1/3 md:w-64 aspect-[3/4] md:aspect-video bg-slate-800 rounded-xl overflow-hidden shadow-2xl border-2 border-white/20 z-20">
           <video 
             ref={localVideoRef} 
             autoPlay 
             playsInline 
             muted 
             className="w-full h-full object-cover origin-center scale-x-[-1]" 
           />
        </div>
      )}

      {/* Control Bar */}
      <div className="absolute bottom-0 left-0 w-full p-6 md:p-8 flex justify-center gap-4 bg-gradient-to-t from-black/90 to-transparent z-30">
        <button onClick={toggleAudio} className={`p-4 rounded-full transition-all backdrop-blur-md ${isAudioMuted ? 'bg-red-500/20 text-red-500 border border-red-500/50' : 'bg-white/10 text-white border border-white/10 hover:bg-white/20'}`}>
          {isAudioMuted ? (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7.02 7.02 0 01-1.38 4.1M5 11a7.02 7.02 0 001.38 4.1M2 2l20 20M9 9v3a3 3 0 005.12 2.12M15 9.34V4a3 3 0 00-5.94-.6"></path></svg>
          ) : (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path></svg>
          )}
        </button>

        {callType === 'video' && (
          <button onClick={toggleVideo} className={`p-4 rounded-full transition-all backdrop-blur-md ${isVideoMuted ? 'bg-red-500/20 text-red-500 border border-red-500/50' : 'bg-white/10 text-white border border-white/10 hover:bg-white/20'}`}>
            {isVideoMuted ? (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
            ) : (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
            )}
          </button>
        )}

        <button onClick={endCall} className="p-4 px-8 rounded-full transition-all backdrop-blur-md bg-red-600 hover:bg-red-500 text-white shadow-[0_0_20px_rgba(220,38,38,0.5)] font-bold flex items-center gap-2">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M16 8l-8 8m0-8l8 8" /></svg>
          End Call
        </button>
      </div>

    </div>
  );
};

export default CallOverlay;
