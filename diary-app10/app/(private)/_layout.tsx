import { Stack } from "expo-router";

export default function Layout() {
    return <Stack screenOptions={{ headerBackTitle: "Kembali" }}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="create" options={{ title: "Tambah Diary" }} />
        <Stack.Screen name="detail/[id]" options={{ title: "Detail Diary" }} />
        <Stack.Screen name="edit/[id]" options={{ title: "Edit Diary" }} />
    </Stack>;
}
