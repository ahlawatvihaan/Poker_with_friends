import { socket, subscribeToServerEvents } from '@/lib/socket';
import { useRoomStore } from '@/store/room';

export function startRoomSync(): () => void {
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

  if (!socket.connected) {
    socket.connect();
  }

  return () => {
    unsubscribe();
    socket.off('connect', handleConnect);
    socket.off('disconnect', handleDisconnect);
    socket.off('connect_error', handleConnectError);
    socket.disconnect();
  };
}
