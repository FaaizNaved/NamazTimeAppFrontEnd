// Android wakes the closed app without drawing any screen, so the tasks it runs then are loaded here.
import '@/services/background-scheduler';
import '@/services/notification-handler';
import 'expo-router/entry';
