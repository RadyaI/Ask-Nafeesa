import { Link } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import { Button } from "@/components/button";
import { Screen } from "@/components/screen";
import { TextField } from "@/components/text-field";
import { useAuth } from "@/features/auth/auth-provider";

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    if (!email.trim() || !password) {
      setError("Email dan kata sandi wajib diisi.");
      return;
    }
    setLoading(true);
    setError(null);
    const { error } = await signIn(email.trim(), password);
    if (error) setError(error);
    setLoading(false);
    // Jika sukses, route guard di _layout otomatis memindahkan ke halaman sesuai role
  }

  return (
    <Screen scroll>
      <View className="flex-1 justify-center gap-8 py-10">
        <View className="gap-2">
          <Text className="text-3xl font-bold text-primary-700">Ask Nafeesa</Text>
          <Text className="text-base text-muted">Masuk untuk melanjutkan.</Text>
        </View>

        <View className="gap-4">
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
            autoComplete="password"
            placeholder="••••••••"
          />
          {error ? <Text className="text-sm text-red-600">{error}</Text> : null}
        </View>

        <View className="gap-4">
          <Button title="Masuk" onPress={onSubmit} loading={loading} />
          <View className="flex-row justify-center gap-1">
            <Text className="text-muted">Belum punya akun?</Text>
            <Link href="/register" className="font-semibold text-primary-600">
              Daftar
            </Link>
          </View>
        </View>
      </View>
    </Screen>
  );
}
