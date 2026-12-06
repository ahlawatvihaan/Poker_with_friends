import { loadSessionToken } from '@/lib/session';
import { socket, subscribeToServerEvents } from '@/lib/socket';
import { useRoomStore } from '@/store/room';

export function startRoomSync(): () => void {
  let disposed = false;

  const unsubscribe = subscribeToServerEvents((event) => {
    useRoomStore.getState().handleServerEvent(event);
  });

  const handleConnect = () => {
    const store = useRoomStore.getState();
    store.setConnected(true);
    if (store.sessionToken) store.resumeSession();
  };
  const handleDisconnect = () => useRoomStore.getState().setConnected(false);
  const handleConnectError = () => useRoomStore.getState().setConnected(false);

  socket.on('connect', handleConnect);
  socket.on('disconnect', handleDisconnect);
  socket.on('connect_error', handleConnectError);

  void loadSessionToken().then((token) => {
    if (disposed) return;
    const store = useRoomStore.getState();
    if (token) store.setSessionToken(token);
    if (socket.connected) {
      if (store.sessionToken) store.resumeSession();
    } else {
      socket.connect();
    }
  });

  return () => {
    disposed = true;
    unsubscribe();
    socket.off('connect', handleConnect);
    socket.off('disconnect', handleDisconnect);
    socket.off('connect_error', handleConnectError);
    socket.disconnect();
  };
}
