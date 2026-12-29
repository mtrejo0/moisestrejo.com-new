"use client"

import { useState, useEffect } from "react"
import axios from "axios"
import { AnimatePresence, motion } from "framer-motion"
import { Heart, Loader } from "lucide-react"

const Comments = () => {
  const [comments, setComments] = useState([])
  const [name, setName] = useState("")
  const [comment, setComment] = useState("")
  const [error, setError] = useState("")
  const [nameError, setNameError] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showSuccessMessage, setShowSuccessMessage] = useState(false)

  useEffect(() => {
    fetchComments()
  }, [])

  const fetchComments = async () => {
    try {
      const response = await axios.get("/api/comment", { withCredentials: true })
      setComments(response.data)
    } catch (error) {
      console.error("Error fetching comments:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!name.trim()) {
      setNameError("Name is required")
      setError("")
      return
    }

    if (!comment.trim()) {
      setNameError("")
      setError("Comment text is required")
      return
    }

    setIsSubmitting(true)
    setNameError("")
    setError("")

    try {
      const response = await axios.post(
        "/api/comment",
        {
          name: name.trim(),
          comment: comment.trim(),
        },
        { withCredentials: true },
      )

      if (response.status === 201) {
        setName("")
        setComment("")
        setNameError("")
        setError("")
        fetchComments()
        setShowSuccessMessage(true)
        setTimeout(() => setShowSuccessMessage(false), 3000)
      }
    } catch (error) {
      console.error("Error posting comment:", error)
      setError(error.response?.data?.error || "Failed to post comment. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLike = async (id) => {
    const current = comments.find((c) => c._id === id)
    if (!current || current.liked) return

    setComments((prevComments) =>
      prevComments.map((c) => (c._id === id ? { ...c, likes: (c.likes || 0) + 1, liked: true } : c)),
    )

    try {
      await axios.put(`/api/comment/like/${id}`, null, { withCredentials: true })
    } catch (error) {
      console.error("Error liking comment:", error)
      if (error.response?.status === 429) {
        setComments((prevComments) =>
          prevComments.map((c) => (c._id === id ? { ...c, likes: Math.max((c.likes || 1) - 1, 0), liked: true } : c)),
        )
        return
      }
      setComments((prevComments) =>
        prevComments.map((c) =>
          c._id === id ? { ...c, likes: Math.max((c.likes || 1) - 1, 0), liked: false } : c,
        ),
      )
    }
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-xl font-semibold text-gray-900">Comments</h2>
      </div>

      <div className="p-6">
        {/* Success Message */}
        <AnimatePresence>
          {showSuccessMessage && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mb-4 text-sm text-gray-600"
            >
              Comment posted
            </motion.div>
          )}
        </AnimatePresence>

        {/* Comment Form */}
        <form onSubmit={handleSubmit} className="mb-8 space-y-3" noValidate>
          <div>
            <label htmlFor="name" className="mb-1 block text-sm font-medium text-gray-900">
              Name <span className="text-red-600" aria-hidden="true">*</span>
              <span className="sr-only">required</span>
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (e.target.value.trim()) setNameError("")
              }}
              placeholder="Your name"
              autoComplete="name"
              aria-required="true"
              aria-invalid={nameError ? "true" : "false"}
              aria-describedby="name-required"
              className={`w-full p-2 border rounded-md focus:outline-none ${
                nameError ? "border-red-500 focus:border-red-500" : "border-gray-300 focus:border-gray-400"
              }`}
              required
            />
            <p
              id="name-required"
              className={`mt-1 text-sm ${nameError ? "text-red-600" : "text-gray-500"}`}
            >
              {nameError || "Name is required"}
            </p>
          </div>
          <textarea
            id="comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Add a comment..."
            aria-required="true"
            className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:border-gray-400 resize-none"
            rows={3}
            required
          />
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full px-4 py-2 bg-gray-900 text-white rounded-md hover:bg-gray-800 transition-colors text-sm disabled:opacity-50"
          >
            {isSubmitting ? "Posting..." : "Post"}
          </button>

          {error && (
            <p className="text-red-600 text-sm">{error}</p>
          )}
        </form>

        {/* Comments List */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="flex justify-center items-center py-8">
              <Loader size={20} className="animate-spin text-gray-400" />
            </div>
          ) : comments.length === 0 ? (
            <p className="text-gray-500 text-sm text-center py-8">No comments yet</p>
          ) : (
            <div className="space-y-4">
              {comments.map((comment) => (
                <div
                  key={comment._id}
                  className="border-b border-gray-200 pb-4 last:border-0 last:pb-0"
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-sm font-medium text-gray-900">{comment.name}</span>
                    <span className="text-xs text-gray-500">
                      {new Date(comment.timestamp).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 mb-2">{comment.comment}</p>
                  <button
                    onClick={() => handleLike(comment._id)}
                    disabled={comment.liked}
                    aria-pressed={comment.liked ? "true" : "false"}
                    className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 disabled:cursor-default"
                  >
                    <Heart size={14} className={comment.liked ? "fill-red-500 text-red-500" : ""} />
                    <span>{comment.likes || 0}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Comments
