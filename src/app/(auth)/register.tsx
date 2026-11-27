import { Link } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import { Button } from "@/components/button";
import { Screen } from "@/components/screen";
import { TextField } from "@/components/text-field";
import { useAuth } from "@/features/auth/auth-provider";

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    if (!fullName.trim() || !email.trim() || !password) {
      setError("Semua kolom wajib diisi.");
      return;
    }
    if (password.length < 6) {
      setError("Kata sandi minimal 6 karakter.");
      return;
    }
    if (password !== confirm) {
      setError("Konfirmasi kata sandi tidak sama.");
      return;
    }
    setLoading(true);
    setError(null);
    const { error } = await signUp(fullName.trim(), email.trim(), password);
    setLoading(false);

    if (error) {
      setError(error);
    }
  }

  return (
    <Screen scroll>
      <View className="flex-1 justify-center gap-8 py-10">
        <View className="gap-2">
          <Text className="text-3xl font-bold text-primary-700">Buat akun</Text>
          <Text className="text-base text-muted">Daftar untuk mulai memakai Ask Nafeesa.</Text>
        </View>

        <View className="gap-4">
          <TextField
            label="Nama lengkap"
            value={fullName}
            onChangeText={setFullName}
            autoCapitalize="words"
            autoComplete="name"
            placeholder="Nama kamu"
          />
          <TextField
            label="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoComplete="email"
            placeholder="nama@email.com"
          />
          <TextField
            label="Kata sandi"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="Minimal 6 karakter"
          />
          <TextField
            label="Ulangi kata sandi"
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry
            placeholder="••••••••"
          />
          {error ? <Text className="text-sm text-red-600">{error}</Text> : null}
        </View>

        <View className="gap-4">
          <Button title="Daftar" onPress={onSubmit} loading={loading} />
          <View className="flex-row justify-center gap-1">
            <Text className="text-muted">Sudah punya akun?</Text>
            <Link href="/login" className="font-semibold text-primary-600">
              Masuk
            </Link>
          </View>
        </View>
      </View>
    </Screen>
  );
}