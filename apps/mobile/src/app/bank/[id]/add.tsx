import { useLocalSearchParams } from 'expo-router';
import { KeepsakeEditor } from '@/components/KeepsakeEditor';

export default function AddKeepsake() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <KeepsakeEditor bankId={id} />;
}
