import Capacitor
import SwiftUI

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController { GameViewController() }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

private final class GameViewController: CAPBridgeViewController {
    override func router() -> Router { FolderRouter() }

    override func capacitorDidLoad() { bridge?.registerPluginInstance(ProgressCopyPlugin()) }

    #if DEBUG
    /// For the reports of the tests: what the clock, the camera and the home indicator take from the screen.
    override func viewSafeAreaInsetsDidChange() {
        super.viewSafeAreaInsetsDidChange()
        print("AUDIT safe area \(view.safeAreaInsets) in \(view.bounds.size)")
    }
    #endif
}

/// iOS may empty a web view's storage when the phone runs out of space. This file belongs to the app itself and stays. src/data/backup.ts fills and reads it, and hands a backup to the player.
@objc(ProgressCopyPlugin)
final class ProgressCopyPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "ProgressCopyPlugin"
    let jsName = "ProgressCopy"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "write", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "read", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "share", returnType: CAPPluginReturnPromise)
    ]
    private let file = URL.applicationSupportDirectory.appending(path: "progress.json")

    @objc func write(_ call: CAPPluginCall) {
        do {
            try FileManager.default.createDirectory(at: .applicationSupportDirectory, withIntermediateDirectories: true)
            try Data(call.getString("text", "").utf8).write(to: file, options: .atomic)
            call.resolve()
        } catch {
            call.reject("The copy of the progress wasn't written: \(error.localizedDescription)")
        }
    }

    @objc func read(_ call: CAPPluginCall) {
        call.resolve(["text": (try? String(contentsOf: file, encoding: .utf8)) ?? ""])
    }

    @objc func share(_ call: CAPPluginCall) {
        let backup = URL.temporaryDirectory.appending(path: call.getString("name", "backup.json"))
        do {
            try Data(call.getString("text", "").utf8).write(to: backup, options: .atomic)
        } catch {
            return call.reject("The backup wasn't written: \(error.localizedDescription)")
        }
        DispatchQueue.main.async { [weak self] in
            guard let game = self?.bridge?.viewController else { return call.reject("There is no screen to open the share sheet on.") }
            let sheet = UIActivityViewController(activityItems: [backup], applicationActivities: nil)
            sheet.completionWithItemsHandler = { [weak sheet] _, done, _, _ in
                // Also called when the player turns back from one way of sharing and the sheet is still open.
                if done || sheet?.presentingViewController == nil || sheet?.isBeingDismissed == true { call.resolve(["done": done]) }
            }
            // An iPad needs a place to hang the sheet on: the middle of the page.
            sheet.popoverPresentationController?.sourceView = game.view
            sheet.popoverPresentationController?.sourceRect = CGRect(x: game.view.bounds.midX, y: game.view.bounds.midY, width: 0, height: 0)
            sheet.popoverPresentationController?.permittedArrowDirections = []
            game.present(sheet, animated: true)
        }
    }
}

/// Every page of the game lies in a folder of its own. Capacitor's own router would answer a reload of /profile/ with the start page.
private struct FolderRouter: Router {
    var basePath = ""

    func route(for path: String) -> String {
        let file = URL(fileURLWithPath: basePath + path)
        return (file.pathExtension.isEmpty ? file.appendingPathComponent("index.html") : file).path
    }
}
