// import { useState } from "react";
// import { getRallies, createRally } from "./rallyServices";

// function RallyApiTest() {
//     const [result, setResult] = useState("");
//     const [loading, setLoading] = useState(false);

//     const handleGetRallies = async () => {
//         try {
//             setLoading(true);

//             const response = await getRallies();

//             setResult(JSON.stringify(response, null, 2));
//         } catch (error) {
//             setResult(
//                 error instanceof Error ? error.message : "Request failed"
//             );
//         } finally {
//             setLoading(false);
//         }
//     };

//     const handleCreateRally = async () => {
//         try {
//             setLoading(true);

//             const response = await createRally({
//                 title: "Frontend Testing Rally",
//                 description: "Testing Rally API integration",
//             });

//             setResult(JSON.stringify(response, null, 2));
//         } catch (error) {
//             setResult(
//                 error instanceof Error ? error.message : "Request failed"
//             );
//         } finally {
//             setLoading(false);
//         }
//     };

//     return (
//         <div>
//             <h2>Rally API Testing</h2>

//             <button onClick={handleGetRallies} disabled={loading}>
//                 Get Rallies
//             </button>

//             <button onClick={handleCreateRally} disabled={loading}>
//                 Create Rally
//             </button>

//             {loading && <p>Loading...</p>}

//             <pre>{result}</pre>
//         </div>
//     );
// }

// export default RallyApiTest;