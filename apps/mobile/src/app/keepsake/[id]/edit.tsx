import { useLocalSearchParams } from 'expo-router';
import { KeepsakeEditor } from '@/components/KeepsakeEditor';

export default function EditKeepsake() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <KeepsakeEditor keepsakeId={id} />;
}
