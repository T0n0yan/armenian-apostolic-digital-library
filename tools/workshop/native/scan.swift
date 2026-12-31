// Նկարներից 3D՝ macOS-ի ներկառուցված շարժիչով (Object Capture)։ Անվճար է, ինտերնետ պետք չէ։
// Կանչվում է՝ scan <նկարների թղթապանակ> <ելքի թղթապանակ> <preview|reduced|medium> <normal|high> <sequential|unordered>
// Ամեն տող ելքում մեկ JSON է, որ սերվերը կարդա ընթացքը։ Տեսախցիկների տեղերն ասելուց հետո սպասում է մեկ տող պատասխանի.
// {"center","axes","half"}՝ որ տուփի մեջ է եկեղեցին, կամ {}՝ ամբողջը։ Այդպես մանրամասնությունը դաշտի վրա չի ծախսվում։
import Foundation
import RealityKit

func say(_ values: [String: Any]) {
  guard let data = try? JSONSerialization.data(withJSONObject: values) else { return }
  FileHandle.standardOutput.write(data + Data([10]))
}

typealias Request = PhotogrammetrySession.Request

/** Սերվերի պատասխանը՝ տուփ, որի ներսն է հավաքվում։ */
func box() -> Request.Geometry? {
  guard let data = readLine()?.data(using: .utf8), let given = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
    let c = given["center"] as? [Double], let axes = given["axes"] as? [[Double]], let h = given["half"] as? [Double], c.count == 3, h.count == 3, axes.count == 3 else { return nil }
  let vec = { (v: [Double]) in SIMD3<Float>(Float(v[0]), Float(v[1]), Float(v[2])) }
  let turn = simd_quatf(simd_float3x3(vec(axes[0]), vec(axes[1]), vec(axes[2]))), mid = turn.inverse.act(vec(c))
  return Request.Geometry(orientedBounds: OrientedBoundingBox(orientation: turn, boundingBox: BoundingBox(min: mid - vec(h), max: mid + vec(h))))
}

@main struct Scan {
  static func main() async {
    let args = CommandLine.arguments
    guard args.count >= 6 else { say(["error": "args"]); exit(2) }
    guard PhotogrammetrySession.isSupported else { say(["error": "unsupported"]); exit(3) }
    var setup = PhotogrammetrySession.Configuration()
    // Շենքը առարկա չէ. ֆոնը չկտրել, այլապես պատերը կկորչեն
    setup.isObjectMaskingEnabled = false
    setup.featureSensitivity = args[4] == "high" ? .high : .normal
    setup.sampleOrdering = args[5] == "sequential" ? .sequential : .unordered
    let detail: Request.Detail = ["preview": .preview, "medium": .medium][args[3]] ?? .reduced
    let out = URL(fileURLWithPath: args[2], isDirectory: true)
    do {
      let session = try PhotogrammetrySession(input: URL(fileURLWithPath: args[1], isDirectory: true), configuration: setup)
      try session.process(requests: [.poses])
      var building = false
      for try await event in session.outputs {
        switch event {
        case .requestProgress(let request, let part):
          if case .modelFile = request { say(["progress": part]) }
        case .requestComplete(_, .poses(let poses)):
          say(["cameras": poses.posesBySample.values.map { [$0.translation.x, $0.translation.y, $0.translation.z] }])
        case .requestError(_, let error):
          say(["error": String(describing: error)]); exit(4)
        case .invalidSample(_, let reason): say(["bad": reason])
        case .processingComplete:
          if building { say(["done": true]); exit(0) }
          building = true
          try session.process(requests: [.modelFile(url: out, detail: detail, geometry: box())])
        case .processingCancelled: say(["error": "cancelled"]); exit(5)
        default: break
        }
      }
    } catch { say(["error": String(describing: error)]); exit(6) }
  }
}

// Ինչ է անում այս ֆայլը. նկարների թղթապանակից հավաքում է եկեղեցու սկանը. աշխատեցնում է server/scan.mjs-ը։
