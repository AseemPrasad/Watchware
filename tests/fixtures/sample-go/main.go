package main

import "fmt"

type ServerInterface interface {
	Start() error
}

type Server struct {
	Port int
}

func (s *Server) Start() error {
	fmt.Println("Server starting")
	return nil
}

func NewServer(port int) *Server {
	return &Server{Port: port}
}
