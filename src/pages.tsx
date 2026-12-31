import { createRoot } from "react-dom/client"
import { RouterProvider, createHashHistory } from "@tanstack/react-router"
import { getRouter } from "./router"
import "./styles.css"

const router = getRouter()
Reflect.deleteProperty(router.routeTree.options, "shellComponent")
router.update({...router.options, history: createHashHistory()})
createRoot(document.getElementById("root")!).render(<RouterProvider router={router} />)

