import { FlatList, ScrollView, Text, View } from "react-native";

export function App({ items }) {
  return (
    <ScrollView>
      <Card>
        <Card>
          <Text>12.5k</Text>
        </Card>
      </Card>
      <FlatList data={items} renderItem={({ item }) => <Text>{item.name}</Text>} />
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "green" }} />
      <Text>One dashboard for every edge location your team owns.</Text>
    </ScrollView>
  );
}