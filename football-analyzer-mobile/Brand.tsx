import { View } from "react-native";
import Svg, { G, Path } from "react-native-svg";
import { Txt, s, colors } from "./ui";
export default function Brand({
  nativeFont = false,
}: {
  nativeFont?: boolean;
}) {
  return (
    <View style={[s.row, { gap: 6 }]}>
      <Svg width={52} height={36} viewBox="0 0 136 88">
        <G transform="translate(14 0) skewX(-12)" fill="#fff">
          <Path
            fillRule="evenodd"
            d="M10 17H43V69H7V56H29V47H10L4 41V23L10 17ZM18 29V36H29V29H18Z"
          />
          <Path
            fillRule="evenodd"
            d="M56 17H83L89 23V63L83 69H56L50 63V23L56 17ZM64 30V56H75V30H64Z"
          />
          <Path
            fill={colors.green}
            d="M96 4H107V15H118V26H107V37H96V26H85V15H96V4ZM4 76H88L82 84H4V76Z"
          />
        </G>
      </Svg>
      <Txt
        style={[
          s.heading,
          {
            fontStyle: "italic",
            ...(nativeFont ? { fontFamily: undefined } : {}),
          },
        ]}
      >
        UZAT
      </Txt>
    </View>
  );
}
