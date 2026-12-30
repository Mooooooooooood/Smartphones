import Capacitor
import SwiftUI

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController { GameViewController() }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

private final class GameViewController: CAPBridgeViewController {
    override func router() -> Router { FolderRouter() }

    #if DEBUG
    /// For the reports of the tests: what the clock, the camera and the home indicator take from the screen.
    override func viewSafeAreaInsetsDidChange() {
        super.viewSafeAreaInsetsDidChange()
        print("AUDIT safe area \(view.safeAreaInsets) in \(view.bounds.size)")
    }
    #endif
}

/// Every page of the game lies in a folder of its own. Capacitor's own router would answer a reload of /profile/ with the start page.
private struct FolderRouter: Router {
    var basePath = ""

    func route(for path: String) -> String {
        let file = URL(fileURLWithPath: basePath + path)
        return (file.pathExtension.isEmpty ? file.appendingPathComponent("index.html") : file).path
    }
}
