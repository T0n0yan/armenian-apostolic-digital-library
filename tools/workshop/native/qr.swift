// QR կոդ՝ հեռախոսը միացնելու համար։ Կանչվում է՝ qr <տեքստ>, ելքը PNG է։
import AppKit
import CoreImage.CIFilterBuiltins

let code = CIFilter.qrCodeGenerator()
code.message = Data(CommandLine.arguments[1].utf8)
code.correctionLevel = "M"
let big = code.outputImage!.transformed(by: CGAffineTransform(scaleX: 12, y: 12))
FileHandle.standardOutput.write(NSBitmapImageRep(ciImage: big).representation(using: .png, properties: [:])!)

// Ինչ է անում այս ֆայլը. նկարում է QR կոդը. աշխատեցնում է server/phone.mjs-ը։
