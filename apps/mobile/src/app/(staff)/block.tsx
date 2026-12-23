import { router } from 'expo-router';
import { BlockForm } from '@/features/staff/BlockForm';

export default function BlockScreen() {
  return (
    <BlockForm
      onDone={() => (router.canGoBack() ? router.back() : router.replace('/availability'))}
    />
  );
}
