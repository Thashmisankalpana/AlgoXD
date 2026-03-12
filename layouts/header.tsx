import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface IHeader {
  Left?: React.ReactNode;
  leftText?: string;
  Center?: React.ReactNode;
  Right?: React.ReactNode;
  SubText?: string;
}

const Header = ({ Left, leftText, Center, Right, SubText }: IHeader) => {
  return (
    <SafeAreaView
      edges={["left", "right"]} // removes TOP safe area
      style={{ backgroundColor: "#fff" }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-start",
          paddingTop: 16,
          paddingBottom: 12,
        }}
      >
        {/* LEFT TEXT */}
        <View style={{ flex: 1 }}>
          {leftText && (
            <Text style={{ fontSize: 22, fontWeight: "700", color: "#000" }}>
              {leftText}
            </Text>
          )}

          {SubText && (
            <Text
              style={{
                fontSize: 14,
                color: "#6B7280",
                marginTop: 4,
              }}
            >
              {SubText}
            </Text>
          )}
        </View>

        {/* RIGHT ICON */}
        {Right && <View style={{ marginTop: 4 }}>{Right}</View>}
      </View>
    </SafeAreaView>
  );
};

export default Header;
